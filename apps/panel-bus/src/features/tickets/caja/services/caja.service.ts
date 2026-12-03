import { api } from "../../../../services/axiosInstance";
import type { BusResponse } from "../interface/bus.interface";
import type { BusAvailabilityResponse } from "../interface/busAvailability";
import type { MyCashiersResponse } from "../interface/caja.interface";
import type { LoginFact } from "../interface/login.interface";
import type { MethodPaymentResponse } from "../interface/method.payment";
import type { CajaSaleRecovery, PostventaReservation, PostVentaReservationResponse } from "../interface/post.interface";
import type { AddProduct } from "../interface/producto.interface";

export const fetchMyCashiers = async (): Promise<MyCashiersResponse[]> => {
  try {
    const response = await api.get("cash/my/cashiers");
    console.log("data de respuesta de cajeros", response.data);
    return response.data;
  } catch (error) {
    console.error("Error fetchMyCashiers:", error);
    throw error;
  }
};

export const fetchBuses = async (
  date: string,
  routeId: string,
): Promise<BusResponse[]> => {
  try {
    const response = await api.get(`/post/buses/admin/${date}/${routeId}`);

    return response.data;
  } catch (error) {
    console.error("Error fetchBuses:", error);
    throw error;
  }
};

export const fetchBusById = async (
  id: string,
): Promise<BusAvailabilityResponse> => {
  try {
    const response = await api.get(`/post/buse/${id}`);
    console.log("repuesta del bus por id", response);
    return response.data;
  } catch (error) {
    console.error("Error fetchBuses:", error);
    throw error;
  }
};

export const methodPayment = async (): Promise<MethodPaymentResponse> => {
  try {
    const response = await api.get("/post/method-payment");
    console.log("repuesta del bus por id", response);
    return response.data;
  } catch (error) {
    console.error("Error methodPayment:", error);
    throw error;
  }
};

export const loginfact = async (data: LoginFact) => {
  try {
    const response = await api.post("/post/login", data);
    return response.data;
  } catch (error) {
    console.error("Error loginfact:", error);
    throw error;
  }
};
export interface ValidateSessionResponse {
  status: string
  authenticated: boolean,
  message: string
}
export const validateSessionfact = async (): Promise<ValidateSessionResponse> => {
  try {
    const response = await api.get("/post/validate");
    return response.data;
  } catch (error) {
    console.error("Error validatefact:", error);
    throw error;
  }
};


export const addProduct = async (data: AddProduct) => {
  try {
    const response = await api.post("/post/carrito/agregar", data);
    return response.data;
  } catch (error) {
    console.error("Error agregarProducto:", error);
    throw error;
  }

}

export const facturaReservation = async (data: PostventaReservation): Promise<PostVentaReservationResponse> => {
  try {
    const response = await api.post("/post", data);
    console.log("respuesta del documento", response.data)
    return response.data;
  } catch (error) {
    console.error("Error facturaReservation:", error);
    throw error;
  }
}

/** Descarga el PDF del comprobante (GET /post/comprobante?url=...). */
export const getComprobante = async (url: string): Promise<Blob> => {
  try {
    const response = await api.get("/post/comprobante", {
      params: { url },
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    console.error("Error getComprobante:", error);
    throw error;
  }


}




export const recuperarVentaCaja = async (reservationId: string): Promise<CajaSaleRecovery> => {
  const response = await api.get<CajaSaleRecovery>(
    `/post/ventas/${encodeURIComponent(reservationId)}/recuperar`,
  );
  return response.data;
};
