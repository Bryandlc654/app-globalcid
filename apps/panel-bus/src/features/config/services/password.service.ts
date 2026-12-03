import { api } from "../../../services/axiosInstance";

export const sendResetPasswordCode = async () => {
    try {
        const response = await api.post("comapny/user/auth/reset/password");
        console.log("Correo de restablecimiento enviado:", response.data);
        return response.data;
    } catch (error) {
        console.error("Error al enviar correo de restablecimiento:", error);
        return null;
    }
};
