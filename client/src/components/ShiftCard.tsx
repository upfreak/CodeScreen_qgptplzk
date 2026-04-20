import React, { useMemo } from "react";
import { Card, CardContent, Typography, Box, Chip } from "@mui/material";
import { Shift } from "../types";
import { mockHourlyPay } from "../utils/mocked-pay";

interface ShiftCardProps {
  shift: Shift;
  workplaceName?: string;
  actionButton: React.ReactNode;
}

function formatRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  return `${start.toLocaleString(undefined, opts)} – ${end.toLocaleString(undefined, {
    ...opts,
    weekday: undefined,
    month: undefined,
    day: undefined,
  })}`;
}

const ShiftCard: React.FC<ShiftCardProps> = ({ shift, workplaceName, actionButton }) => {
  const hourlyRate = useMemo(
    () => mockHourlyPay(shift.id, shift.workplaceId),
    [shift.id, shift.workplaceId],
  );

  const title = workplaceName ?? `Workplace #${shift.workplaceId}`;

  return (
    <Card
      variant="outlined"
      sx={{
        position: "relative",
        overflow: "visible",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "4px",
          background: "linear-gradient(90deg, primary.main, primary.light)",
          borderTopLeftRadius: "12px",
          borderTopRightRadius: "12px",
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography
          variant="h6"
          gutterBottom
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            flexWrap: "wrap",
            color: "primary.main",
          }}
        >
          {title}
        </Typography>
        <Chip size="small" label={shift.jobType} sx={{ mb: 2 }} />
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            {formatRange(shift.startAt, shift.endAt)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Est. rate: ${hourlyRate.toFixed(2)} / hr
          </Typography>
        </Box>
        {actionButton}
      </CardContent>
    </Card>
  );
};

export default ShiftCard;
