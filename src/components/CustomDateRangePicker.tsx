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
  const handlePresetSelect = (years: number) => {
    const today = new Date();
    const pastDate = new Date();
    pastDate.setFullYear(today.getFullYear() - years);
    onChange([pastDate, today]);
  };

  return (
    <div className="date-picker-container">
      {label && <label>{label}</label>}
      <DatePicker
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
      />
      <div style={{ marginTop: "10px" }}>
        <button onClick={() => handlePresetSelect(1)}>1 Year</button>
        <button onClick={() => handlePresetSelect(2)}>2 Years</button>
        <button onClick={() => handlePresetSelect(3)}>3 Years</button>
      </div>
    </div>
  );
};

export default CustomDateRangePicker;
