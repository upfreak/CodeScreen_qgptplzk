import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Typography, Button, CircularProgress, Box, Alert } from "@mui/material";
import { CURRENT_WORKER_ID } from "../App";
import ShiftCard from "./ShiftCard";
import type { Shift } from "../types";
import axios from "axios";
import { fetchAllPages } from "../api/paginated-fetch";

interface AvailableShiftsProps {
  workplaceById: Record<number, string>;
}

const AvailableShifts: React.FC<AvailableShiftsProps> = ({ workplaceById }) => {
  const queryClient = useQueryClient();

  const { data: availableShifts = [], isLoading, isError } = useQuery({
    queryKey: ["available-shifts"],
    queryFn: () => fetchAllPages<Shift>("/api/shifts?workerId=null"),
  });

  const claimMutation = useMutation({
    mutationFn: (shiftId: number) => {
      return axios.post(`/api/shifts/${shiftId}/claim`, {
        workerId: CURRENT_WORKER_ID,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["available-shifts"] });
      queryClient.invalidateQueries({ queryKey: ["booked-shifts"] });
    },
  });

  if (isLoading) {
    return <CircularProgress />;
  }

  if (isError) {
    return <Typography color="error">Error loading shifts</Typography>;
  }

  return (
    <div>
      <Typography variant="h6" gutterBottom>
        Available Shifts
      </Typography>
      {claimMutation.isError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not claim this shift. Please try again.
        </Alert>
      ) : null}

      {availableShifts.length === 0 ? (
        <Typography color="textSecondary">No available shifts</Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {availableShifts.map((shift) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              workplaceName={workplaceById[shift.workplaceId]}
              actionButton={
                <Button
                  onClick={() => claimMutation.mutate(shift.id)}
                  disabled={claimMutation.isPending}
                >
                  Claim Shift
                </Button>
              }
            />
          ))}
        </Box>
      )}
    </div>
  );
};

export default AvailableShifts;
