import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { RECORD_DEEPLINK } from './localReminders.native';

export function useForegroundPush(): void {
  useEffect(() => {
    Notifications.setNotificationHandler({
      async handleNotification(notification) {
        const isReminder = notification.request.content.data?.deeplink === RECORD_DEEPLINK;
        return {
          shouldShowBanner: isReminder,
          shouldShowList: isReminder,
          shouldPlaySound: isReminder,
          shouldSetBadge: false,
        };
      },
    });
    return () => Notifications.setNotificationHandler(null);
  }, []);
}
