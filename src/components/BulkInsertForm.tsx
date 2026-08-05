import axios from "axios";
import React, { useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import moment from "moment";
import { AlertTriangle, FileStack } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { API_TRANSACTIONS_URL } from "../services/api";

type BulkFormData = {
  title: string;
  date: string;
  status: string;
  amount: number | null;
};
type TabNames = "pending" | "completed" | "later";
type BulkInsertFormProps = {
  fetchTransactions: (
    tab: TabNames,
    page: number,
    searchQuery: string
  ) => Promise<boolean>;
  pagination: {
    pending: { currentPage: number; limit: number; totalItems: number };
    completed: { currentPage: number; limit: number; totalItems: number };
    later: { currentPage: number; limit: number; totalItems: number };
  };
  onSuccess: () => void;
};
const BulkInsertForm: React.FC<BulkInsertFormProps> = ({
  fetchTransactions,
  pagination,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<BulkFormData>({
    title: "",
    date: "",
    status: "",
    amount: null,
  });
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleBulkInsert = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedDate = formData.date;

    if (!validateDate(selectedDate)) {
      console.error("Invalid date selected:", selectedDate);
      setErrorMessage("Please select a valid date.");
      return;
    }

    const today = moment().startOf("day");
    const selectedMomentDate = moment(selectedDate, "YYYY-MM-DD");

    if (selectedMomentDate.isAfter(today)) {
      console.error("Selected date is in the future:", selectedDate);
      setErrorMessage(
        "Future dates are not allowed. Please select a valid date."
      );
      return;
    }
    const selectedMonth = selectedDate.split("-")[1];
    const selectedYear = selectedDate.split("-")[0];

    const entries = formData.title.split("\n");

    const transactions = processBulkEntries(
      entries,
      selectedMonth,
      selectedYear
    );
    const skippedEntries = entries.length - transactions.length;

    if (transactions.length === 0) {
      console.warn("No valid transactions found.");

      return;
    }

    if (skippedEntries > 0) {
      console.warn(
        `${skippedEntries} entries were skipped due to invalid data.`
      );
    }

    try {
      const response = await axios.post(`${API_TRANSACTIONS_URL}/bulk`, {
        transactions,
      });

      setFormData({
        title: "",
        date: "",
        status: "",
        amount: null,
      });
      toast.success("Bulk insert successful!");
      fetchTransactions("pending", pagination.pending.currentPage, "");
      onSuccess();
    } catch (error) {
      console.error("Bulk insert failed:", error);
      toast.error("Bulk insert failed. Please try again.");
    }
  };

  const validateDate = (date: string) => {
    if (!date) {
      setErrorMessage("Date is required.");
      return false;
    }
    const isValid = moment(date, "YYYY-MM-DD", true).isValid();

    return isValid;
  };

  const isValidDate = (day: number, month: number, year: number): boolean => {
    const date = new Date(year, month - 1, day);
    const isValid =
      date.getDate() === day &&
      date.getMonth() === month - 1 &&
      date.getFullYear() === year;

    return isValid;
  };

  const processBulkEntries = (
    entries: string[],
    selectedMonth: string,
    selectedYear: string
  ) => {
    const validTransactions = [];
    let lastValidDate = "";
    const skippedEntries = [];

    // Anchored to the start of the (trimmed) line — a bare, unanchored match
    // would also fire on ordinals inside the title text itself (e.g. "Called
    // about 1st quarter taxes"), silently corrupting both the date and title.
    const dateRegex = /^(\d{1,2})(st|nd|rd|th)/;

    for (let entry of entries) {
      const trimmedEntry = entry.trim();

      if (!trimmedEntry || trimmedEntry.toLowerCase().includes("nothing")) {
        skippedEntries.push(trimmedEntry);
        continue;
      }

      const dateMatch = trimmedEntry.match(dateRegex);

      if (dateMatch) {
        lastValidDate = dateMatch[0];
      } else if (!lastValidDate) {
        skippedEntries.push(trimmedEntry);

        continue;
      }

      const formattedDate = formatDate(
        lastValidDate,
        selectedMonth,
        selectedYear
      );

      const today = moment().startOf("day");
      const selectedMomentDate = moment(formattedDate, "YYYY-MM-DD");

      if (selectedMomentDate.isAfter(today)) {
        toast.error(`Skipping entry due to future date: ${trimmedEntry}`);
        skippedEntries.push(trimmedEntry);
        continue;
      }

      const titleWithAmount = extractTitle(trimmedEntry, lastValidDate);
      const { amount, title } = extractAmount(titleWithAmount);

      if (formattedDate && title) {
        validTransactions.push({
          date: formattedDate,
          title,
          status: "pending",
          amount,
        });
      } else {
        skippedEntries.push(trimmedEntry);
      }
    }
    if (validTransactions.length === 0) {
      toast.error("No valid entries found.");
    } else if (skippedEntries.length > 0) {
      toast.warning(
        `${skippedEntries.length} ${skippedEntries.length === 1 ? "entry was" : "entries were"} skipped due to invalid format.`
      );
    }

    console.warn("Skipped entries:", skippedEntries);
    return validTransactions;
  };

  const formatDate = (
    inputDate: string,
    selectedMonth: string,
    selectedYear: string
  ) => {
    const regex = /^(\d{1,2})(st|nd|rd|th)?$/;
    const match = inputDate.trim().match(regex);

    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(selectedMonth, 10);
      const year = parseInt(selectedYear, 10);

      const formatted = isValidDate(day, month, year);
      if (formatted) {
        const formattedDate = `${year}-${month
          .toString()
          .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;

        return formattedDate;
      }
    }
    console.error("Invalid date in formatDate function:", inputDate);
    return "";
  };

  const extractTitle = (entry: string, dateMatch: string): string => {
    if (!dateMatch) {
      return entry;
    }

    if (entry.trim() === dateMatch.trim()) {
      return entry;
    }

    const dateIndex = entry.indexOf(dateMatch);

    if (dateIndex === -1) {
      return entry;
    }

    const titleStartIndex = dateIndex + dateMatch.length;

    let adjustedStartIndex = titleStartIndex;

    while (
      entry[adjustedStartIndex] === " " ||
      entry[adjustedStartIndex] === ":"
    ) {
      adjustedStartIndex += 1;
    }

    const title = entry.substring(adjustedStartIndex).trim();

    if (!title || /^[\W_]+$/.test(title)) {
      console.error("Skipping entry with invalid or empty title:", entry);
      return "";
    }

    return title;
  };

  // After the date is stripped, an amount conventionally comes right after
  // it (e.g. "3rd 500 office stationery", "22nd 3k Phonepe recharge") — pull
  // it out into its own field instead of leaving it embedded in the title
  // text, where it was previously always silently discarded (amount always
  // saved as null regardless of what the user typed).
  const extractAmount = (
    text: string
  ): { amount: number | null; title: string } => {
    const match = text.match(/^(\d+(?:\.\d+)?)\s*(k|K)?(?=\s|$)/);

    if (!match) {
      return { amount: null, title: text };
    }

    const hasThousandSuffix = Boolean(match[2]);
    const rawValue = parseFloat(match[1]);

    // A bare number with no "k" suffix is ambiguous — it's just as likely to
    // be a quantity, rating, or duration embedded in the description ("5
    // star hotel stay", "24 hour parking fee", "3 dogs walked") as an actual
    // amount. Real amounts in this app's existing data are either "k"
    // (thousand) suffixed or three digits and up ("500 office stationery",
    // "800 transport fare") — small bare numbers are safer left alone.
    if (!hasThousandSuffix && rawValue < 100) {
      return { amount: null, title: text };
    }

    const remainingTitle = text.slice(match[0].length).trim();

    if (!remainingTitle) {
      // The whole line was just a number with no description — safer to
      // keep it as the title than to create a transaction with an amount
      // but no title (title is required).
      return { amount: null, title: text };
    }

    const value = rawValue * (hasThousandSuffix ? 1000 : 1);
    return { amount: value, title: remainingTitle };
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === "date") {
      const isValidDate = moment(value, "YYYY-MM-DD", true).isValid();
      if (!isValidDate) {
        console.error("Invalid date:", value);
        setFormData((prevData) => ({
          ...prevData,
          [name]: "",
        }));
        return;
      }
    }

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  return (
    <div className="container mt-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-light text-primary">
            <FileStack className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground mb-1">
              Bulk Insert
            </h1>
            <p className="text-sm text-muted">
              Paste one entry per line. Each line should start with a day of
              month, optionally followed by an amount (e.g. "3rd 500 Lunch
              with team" or "22nd 3k Phonepe recharge") — the month/year come
              from the date field below.
            </p>
          </div>
        </div>

        <form onSubmit={handleBulkInsert}>
          {errorMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorMessage}
            </div>
          )}
          <Card className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Bulk Insert
            </h2>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="formDate">
                  Date <span className="text-danger">*</span>
                </Label>
                <Input
                  id="formDate"
                  type="date"
                  name="date"
                  placeholder="Select date"
                  min={"2000-01-01"}
                  max={moment().format("YYYY-MM-DD")}
                  value={formData.date}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="formTitle">
                  Bulk Entries <span className="text-danger">*</span>
                </Label>
                <Textarea
                  id="formTitle"
                  value={formData.title}
                  placeholder="Enter Bulk entries"
                  onChange={handleChange}
                  className="h-[300px] resize-y"
                  name="title"
                  required
                />
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button type="submit">Bulk Insert</Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  onSuccess();
                }}
              >
                Back
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
};

export default BulkInsertForm;
