// application/notification/notification.service.ts
import { Inject, Injectable } from '@nestjs/common';

import { FIREBASE_ADMIN, FirebaseAdminAccessor } from 'src/infrastructure/firebase/firebase.provider';
import { getMessaging, Message } from 'firebase-admin/messaging';

@Injectable()
export class NotificationService {
    constructor(
        @Inject(FIREBASE_ADMIN)
        private readonly firebase: FirebaseAdminAccessor,
    ) { }

    async sendPushNotification(
        token: string,
        payload: Omit<Message, 'token'>,
    ) {
        return await getMessaging(this.firebase.getApp()).send({
            token,
            ...payload,
        });
    }
}