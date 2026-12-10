import { NavigatorScreenParams } from '@react-navigation/native';
import { PendingOrder } from '../types';

export type MainTabParamList = {
  HomeTab: undefined;
  CardTab: undefined;
  OrdersTab: undefined;
  WalletTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Payment: { order?: PendingOrder } | undefined;
};
