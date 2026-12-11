import { NavigatorScreenParams } from '@react-navigation/native';
import { PendingOrder } from '../types';

export type MainTabParamList = {
  HomeTab: undefined;
  CardTab: undefined;
  AttendanceTab: undefined;
  OrdersTab: undefined;
  WalletTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  CardNotIssued: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Payment: { order?: PendingOrder } | undefined;
};
