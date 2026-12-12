import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const minutes = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, "0"));

type TimePickerProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  clearable?: boolean;
};

export default function TimePicker({ id, value, onChange, placeholder, disabled, clearable }: TimePickerProps) {
  const [hour, minute] = value.split(":");

  return (
    <Popover>
      <PopoverTrigger
        id={id}
        disabled={disabled}
        render={<Button type="button" variant="outline" className="w-full justify-start text-left font-normal" />}
      >
        <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
        {value || placeholder}
      </PopoverTrigger>

      <PopoverContent className="w-64 p-3" align="start" aria-label={placeholder}>
        <div className="flex items-center gap-3">
          <Select value={hour || null} disabled={disabled} onValueChange={(nextHour) => {
            if (nextHour !== null) onChange(`${nextHour}:${minute || "00"}`);
          }}>
            <SelectTrigger className="min-w-0 flex-1" aria-label="Jam">
              <SelectValue placeholder="Jam" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {hours.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
            </SelectContent>
          </Select>

          <span className="font-semibold" aria-hidden="true">:</span>

          <Select value={minute || null} disabled={disabled} onValueChange={(nextMinute) => {
            if (nextMinute !== null) onChange(`${hour || "00"}:${nextMinute}`);
          }}>
            <SelectTrigger className="min-w-0 flex-1" aria-label="Menit">
              <SelectValue placeholder="Menit" />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {minutes.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {clearable && value && (
          <Button type="button" variant="ghost" size="sm" className="self-end" disabled={disabled} onClick={() => onChange("")}>
            Kosongkan jam
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
