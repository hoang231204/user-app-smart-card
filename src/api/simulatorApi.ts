import { ENV } from '../config';
import {
  ApiEnvelope,
  ApduResult,
  SimulatorSessionInfo,
  StudentCardProfile,
} from '../types';
import {
  DEFAULT_APPLET_AID,
  StudentProfileTlv,
  normalizeAid,
  validateJavaCardAid,
} from '../utils';
import { SimulatorApiException, sendJsonRequest } from './client';

export class SimulatorApiClient {
  readonly baseUrl: string;
  readonly token: string;

  constructor(baseUrl?: string, token?: string) {
    this.baseUrl = (baseUrl ?? ENV.simulatorBaseUrl).replace(/\/+$/, '');
    this.token = token ?? ENV.simulatorToken;
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await sendJsonRequest<{ status?: string }>({
        method: 'GET',
        url: `${this.baseUrl}/actuator/health`,
      });
      return response.status === 'UP';
    } catch {
      return false;
    }
  }

  async createSession(
    cardId?: string,
    profile = 'STUDENT_CARD_V1',
  ): Promise<SimulatorSessionInfo> {
    const data = await this.requestData<Record<string, unknown>>(
      'POST',
      '/api/v1/simulators',
      {
        ...(cardId ? { cardId } : {}),
        profile,
      },
    );
    return {
      sessionId: String(data.sessionId),
      cardId: String(data.cardId ?? ''),
      status: String(data.status),
    };
  }

  async getSessionStatus(sessionId: string): Promise<SimulatorSessionInfo> {
    const data = await this.requestData<Record<string, unknown>>(
      'GET',
      `/api/v1/simulators/${encodeURIComponent(sessionId)}/status`,
    );
    return {
      sessionId: String(data.sessionId),
      cardId: String(data.cardId ?? ''),
      status: String(data.status),
    };
  }

  async installApplet(
    sessionId: string,
    appletAid = DEFAULT_APPLET_AID,
    installParameters = '',
  ): Promise<void> {
    const err = validateJavaCardAid(appletAid);
    if (err) {
      throw new SimulatorApiException('INVALID_AID', err);
    }
    const normalizedAid = normalizeAid(appletAid);
    await this.requestData(
      'POST',
      `/api/v1/simulators/${encodeURIComponent(sessionId)}/applet/install`,
      {
        appletAid: normalizedAid,
        installParameters,
      },
    );
  }

  async transmitApdu(
    sessionId: string,
    commandHex: string,
  ): Promise<ApduResult> {
    const data = await this.requestData<Record<string, unknown>>(
      'POST',
      `/api/v1/simulators/${encodeURIComponent(sessionId)}/apdu`,
      { command: commandHex },
    );
    const statusWord = String(data.statusWord ?? '');
    return {
      sessionId: String(data.sessionId ?? sessionId),
      command: String(data.command ?? commandHex),
      response: String(data.response ?? ''),
      data: String(data.data ?? ''),
      statusWord,
      executionTimeMs: Number(data.executionTimeMs ?? 0),
      isSuccess: statusWord === '9000',
    };
  }

  async selectApplet(
    sessionId: string,
    appletAid = DEFAULT_APPLET_AID,
  ): Promise<ApduResult> {
    const err = validateJavaCardAid(appletAid);
    if (err) {
      throw new SimulatorApiException('INVALID_AID', err);
    }
    const normalizedAid = normalizeAid(appletAid);
    const aidLenHex = (normalizedAid.length / 2)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    return this.transmitApdu(sessionId, `00A40400${aidLenHex}${normalizedAid}`);
  }

  async resetSession(sessionId: string, mode = 'RESET_CARD'): Promise<void> {
    await this.requestData(
      'POST',
      `/api/v1/simulators/${encodeURIComponent(sessionId)}/reset`,
      { mode },
    );
  }

  async terminateSession(sessionId: string): Promise<void> {
    await this.requestData(
      'DELETE',
      `/api/v1/simulators/${encodeURIComponent(sessionId)}`,
    );
  }

  async provisionAndSelect(
    cardId?: string,
    appletAid = DEFAULT_APPLET_AID,
  ): Promise<{ session: SimulatorSessionInfo; selectResult: ApduResult }> {
    const err = validateJavaCardAid(appletAid);
    if (err) {
      throw new SimulatorApiException('INVALID_AID', err);
    }
    const normalizedAid = normalizeAid(appletAid);
    const session = await this.createSession(cardId);
    await this.installApplet(session.sessionId, normalizedAid);
    const selectResult = await this.selectApplet(
      session.sessionId,
      normalizedAid,
    );
    return { session, selectResult };
  }

  async setStudentProfile(
    sessionId: string,
    profile: StudentCardProfile,
  ): Promise<ApduResult> {
    const commands = StudentProfileTlv.buildSetProfileApduChunksHex(profile);
    let lastRes!: ApduResult;
    for (const cmd of commands) {
      lastRes = await this.transmitApdu(sessionId, cmd);
      if (!lastRes.isSuccess) {
        return lastRes;
      }
    }
    return lastRes;
  }

  async getStudentProfile(
    sessionId: string,
  ): Promise<{ apduResult: ApduResult; profile: StudentCardProfile | null }> {
    let offset = 0;
    let fullHex = '';
    let lastRes!: ApduResult;

    while (true) {
      lastRes = await this.transmitApdu(
        sessionId,
        StudentProfileTlv.buildGetProfileApduHex(offset),
      );
      if (!lastRes.isSuccess) {
        return { apduResult: lastRes, profile: null };
      }
      fullHex += lastRes.data;
      const bytesRead = lastRes.data.length / 2;
      if (bytesRead < StudentProfileTlv.chunkSize) {
        break;
      }
      offset += bytesRead;
    }

    if (fullHex) {
      return {
        apduResult: lastRes,
        profile: StudentProfileTlv.decodeHex(fullHex),
      };
    }
    return { apduResult: lastRes, profile: null };
  }

  private async requestData<T extends Record<string, unknown>>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    const payload = await sendJsonRequest<ApiEnvelope<T>>({
      method,
      url: `${this.baseUrl}${path}`,
      bearerToken: this.token,
      body,
    });
    if (payload.success !== true || !payload.data) {
      throw new SimulatorApiException(
        payload.error?.code ?? 'SIMULATOR_ERROR',
        payload.error?.message ?? 'Simulator request failed',
      );
    }
    return payload.data;
  }
}
