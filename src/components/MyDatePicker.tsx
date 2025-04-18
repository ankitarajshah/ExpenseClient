import React from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

interface DatePickerProps {
  label?: string;
  selectedDate: Date | null;
  onChange: (date: Date | null) => void;
  dateFormat?: string;
  minDate?: Date;
  maxDate?: Date;
  placeholder?: string;
  isClearable?: boolean;
  showYearDropdown?: boolean;
  showMonthDropdown?: boolean;
}

const CustomDatePicker: React.FC<DatePickerProps> = ({
  label,
  selectedDate,
  onChange,
  dateFormat = "yyyy-MM-dd",
  minDate,
  maxDate,
  placeholder = "Select a date",
  isClearable = true,
  showYearDropdown = true,
  showMonthDropdown = false,
}) => {
  return (
    <div>
      {label && <label>{label}</label>}
      <DatePicker
        selected={selectedDate}
        onChange={onChange}
        dateFormat={dateFormat}
        minDate={minDate}
        maxDate={maxDate}
        placeholderText={placeholder}
        isClearable={isClearable}
        showYearDropdown={showYearDropdown}
        showMonthDropdown={showMonthDropdown}
        scrollableYearDropdown
      />
    </div>
  );
};

export default CustomDatePicker;
