import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Typography, Button, CircularProgress, Box, Alert } from "@mui/material";
import { CURRENT_WORKER_ID } from "../App";
import ShiftCard from "./ShiftCard";
import type { Shift } from "../types";
import axios from "axios";
import { fetchAllPages } from "../api/paginated-fetch";

interface BookedShiftsProps {
  workplaceById: Record<number, string>;
}

const BookedShifts: React.FC<BookedShiftsProps> = ({ workplaceById }) => {
  const queryClient = useQueryClient();

  const { data: bookedShifts = [], isLoading, isError } = useQuery({
    queryKey: ["booked-shifts", CURRENT_WORKER_ID],
    queryFn: () =>
      fetchAllPages<Shift>(`/api/shifts?workerId=${CURRENT_WORKER_ID}`),
  });

  const cancelMutation = useMutation({
    mutationFn: (shiftId: number) => {
      return axios.post(`/api/shifts/${shiftId}/cancel`);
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
        My Booked Shifts
      </Typography>
      {cancelMutation.isError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not cancel this shift. Please try again.
        </Alert>
      ) : null}

      {bookedShifts.length === 0 ? (
        <Typography color="textSecondary">No booked shifts</Typography>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {bookedShifts.map((shift) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              workplaceName={workplaceById[shift.workplaceId]}
              actionButton={
                <Button
                  color="warning"
                  onClick={() => cancelMutation.mutate(shift.id)}
                  disabled={cancelMutation.isPending}
                >
                  Cancel Shift
                </Button>
              }
            />
          ))}
        </Box>
      )}
    </div>
  );
};

export default BookedShifts;
