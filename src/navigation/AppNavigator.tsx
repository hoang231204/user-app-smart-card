import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS } from '../constants';
import { useAuth } from '../contexts';
import {
  CardNotIssuedScreen,
  LoginScreen,
  PaymentScreen,
} from '../screens';
import { getCurrentCard } from '../utils';
import { MainTabs } from './MainTabs';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { isSignedIn, data, loading, error } = useAuth();

  if (isSignedIn && loading && !data && !error) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.blue} />
      </View>
    );
  }

  const currentCard = getCurrentCard(data);
  const hasIssuedCard = Boolean(
    currentCard &&
      currentCard.status !== 'PENDING' &&
      currentCard.status !== 'INIT',
  );

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.pageBackground },
          headerTintColor: COLORS.navy,
          headerShadowVisible: false,
        }}
      >
        {!isSignedIn ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : data && !hasIssuedCard ? (
          <Stack.Screen
            name="CardNotIssued"
            component={CardNotIssuedScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Payment"
              component={PaymentScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
