import { Module } from "@nestjs/common";
import { FirebaseModule } from "src/infrastructure/firebase/firebase.module";
import { NotificationUseCase } from "src/aplication/use-cases/app/notification/notification.use-case";

@Module({
    imports:[FirebaseModule],
    // POST /notifications (push de prueba a un token fijo) se eliminó.
    controllers:[],
    providers:[NotificationUseCase]
})
export class AppNotification {}