import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createAdmin,
    fetchRoles,
    type RolesResponse,
} from "../services/admin.service";
import type { AdminDto } from "../types/admins.types";

export const useCreateAdmin = () => {
    const queryClient = useQueryClient();

    const mutation = useMutation<any, Error, AdminDto>({
        mutationFn: (data: AdminDto) => createAdmin(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["admins"] });
        },
    });

    return {
        ...mutation,
        isLoading: mutation.isPending,
    };
};

export const useRoles = () => {
    return useQuery<RolesResponse[]>({
        queryKey: ["roles"],
        queryFn: fetchRoles,
        staleTime: 5 * 60 * 1000,
        retry: 2,
    });
};
