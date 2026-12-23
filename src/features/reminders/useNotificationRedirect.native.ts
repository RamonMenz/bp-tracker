import * as Notifications from 'expo-notifications';
import { useNavigationContainerRef, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { RECORD_DEEPLINK } from './localReminders.native';

export function useNotificationRedirect(canOpenRecord: boolean, uid: string | undefined): void {
  const router = useRouter();
  const navigation = useNavigationContainerRef();
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const data = lastResponse?.notification.request.content.data;
    if (!canOpenRecord || uid === undefined || data?.deeplink !== RECORD_DEEPLINK) return;
    const owner = data.reminderOwner;

    function openRecord(): void {
      // Consumir também um toque antigo de outra conta para que ele não volte em outro cold start.
      Notifications.clearLastNotificationResponse();
      if (owner === undefined || owner === uid) {
        router.push({ pathname: '/(app)', params: { autoFocus: 'systolic' } });
      }
    }

    if (navigation.isReady()) {
      openRecord();
      return;
    }
    return navigation.addListener('ready', openRecord);
  }, [canOpenRecord, lastResponse, navigation, router, uid]);
}
