import React from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

interface DateRangePickerProps {
  label?: string;
  startDate: Date | null;
  endDate: Date | null;
  onChange: (dates: [Date | null, Date | null]) => void;
  dateFormat?: string;
  minDate?: Date;
  maxDate?: Date;
  placeholder?: string;
  isClearable?: boolean;
}

let rangePickerIdCounter = 0;

const CustomDateRangePicker: React.FC<DateRangePickerProps> = ({
  label,
  startDate,
  endDate,
  onChange,
  dateFormat = "yyyy-MM-dd",
  minDate,
  maxDate,
  placeholder = "Select date range",
  isClearable = true,
}) => {
  const inputId = React.useMemo(
    () => `custom-date-range-picker-${rangePickerIdCounter++}`,
    []
  );

  const handlePresetSelect = (years: number) => {
    const today = new Date();
    const pastDate = new Date();
    pastDate.setFullYear(today.getFullYear() - years);
    onChange([pastDate, today]);
  };

  return (
    <div className="date-picker-container dueDateContainer">
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
        </label>
      )}
      <DatePicker
        id={inputId}
        selected={startDate}
        onChange={(update) => onChange(update as [Date | null, Date | null])}
        startDate={startDate}
        endDate={endDate}
        selectsRange
        dateFormat={dateFormat}
        minDate={minDate}
        maxDate={maxDate}
        placeholderText={placeholder}
        isClearable={isClearable}
        className="form-control"
      />
      <div className="d-flex gap-2 mt-2">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => handlePresetSelect(1)}
        >
          1 Year
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => handlePresetSelect(2)}
        >
          2 Years
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={() => handlePresetSelect(3)}
        >
          3 Years
        </button>
      </div>
    </div>
  );
};

export default CustomDateRangePicker;
