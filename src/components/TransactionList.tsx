import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants';
import { Transaction } from '../types';
import { formatDate, formatMoney } from '../utils';
import { SurfaceCard } from './SurfaceCard';

interface TransactionListProps {
  transactions: Transaction[];
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
}) => {
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  return (
    <>
      <SurfaceCard>
        {transactions.map((tx, index) => {
          const isTopUp = tx.type === 'TOP_UP';
          return (
            <TouchableOpacity
              key={`${tx.id}-${index}`}
              style={[
                styles.row,
                index < transactions.length - 1 && styles.rowBorder,
              ]}
              activeOpacity={0.7}
              onPress={() => setSelectedTx(tx)}
            >
              <View style={styles.avatar}>
                <Ionicons
                  name={isTopUp ? 'add' : 'bag-outline'}
                  size={20}
                  color={COLORS.blue}
                />
              </View>
              <View style={styles.content}>
                <Text style={styles.description} numberOfLines={2}>
                  {tx.description}
                </Text>
                <Text style={styles.subtitle}>
                  {formatDate(tx.createdAt)} ·{' '}
                  {isTopUp ? 'Nạp ví' : 'Thanh toán'}
                </Text>
              </View>
              <Text
                style={[
                  styles.amount,
                  { color: isTopUp ? COLORS.positive : COLORS.navy },
                ]}
              >
                {isTopUp ? '+' : '−'}
                {formatMoney(tx.amount)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </SurfaceCard>

      <Modal
        visible={selectedTx !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedTx(null)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setSelectedTx(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Chi tiết giao dịch</Text>
            {selectedTx ? (
              <View style={styles.modalBody}>
                <Text style={styles.modalDesc}>{selectedTx.description}</Text>
                <Text style={styles.modalText}>
                  Số tiền: {formatMoney(selectedTx.amount)}
                </Text>
                <Text style={styles.modalText}>
                  Ngày: {formatDate(selectedTx.createdAt)}
                </Text>
                <Text style={styles.modalText}>
                  Trạng thái: {selectedTx.status}
                </Text>
              </View>
            ) : null}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedTx(null)}
              >
                <Text style={styles.closeButtonText}>Đóng</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.iconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.navy,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 11,
    color: COLORS.mutedText,
  },
  amount: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
  },
  modalBody: {
    marginTop: 14,
    gap: 6,
  },
  modalDesc: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.navy,
    marginBottom: 4,
  },
  modalText: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  modalNote: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.mutedText,
  },
  modalActions: {
    marginTop: 18,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  closeButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  closeButtonText: {
    color: COLORS.blue,
    fontWeight: '700',
    fontSize: 14,
  },
});
