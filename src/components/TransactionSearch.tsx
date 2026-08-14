import axios from "axios";
import React, { useState, useEffect } from "react";
import Select from "react-select";
import { SingleValue } from "react-select";
import { Search, Plus, Trash2, AlertTriangle } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { API_CATEGORIES_URL } from "../services/api";

type OptionType = {
  label: string;
  value: string;
};

type Category = {
  id: string;
  name: string;
  parentId: string | null;
};

// Formats a Date using its local calendar-date parts (YYYY-MM-DD), as
// opposed to `toISOString()` which converts through UTC first and can shift
// the date by a day depending on the user's timezone offset.
const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const INITIAL_PAGINATION = {
  currentPage: 1,
  limit: 3,
  totalItems: 0,
  totalPages: 0,
};

type TabNames = "pending" | "completed" | "later" | "all";

type TransactionFilterProps = {
  fetchTransactions: (tab: TabNames, page: number, query: string) => void;
  pagination: Record<TabNames, typeof INITIAL_PAGINATION>;
  onSuccess: () => void;
  activeTab: TabNames;
  clearSearch: () => void;
  onSearchResult: (query: string) => void;
};

type Filter = {
  field: string;
  operator: string;
  value: string;
  logicalOperator: "AND";
};

const TransactionFilter: React.FC<TransactionFilterProps> = ({
  fetchTransactions,
  clearSearch,
  pagination,
  onSuccess,
  activeTab,
  onSearchResult,
}) => {
  const [filters, setFilters] = useState<Filter[]>([
    {
      field: "",
      operator: "",
      value: "",
      logicalOperator: "AND",
    },
  ]);
  const [selectedDateValue, setSelectedDateValue] = useState<string | null>(
    "3yr"
  );

  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const fetchCategoriesAndSubcategories = async () => {
      try {
        const categoryResponse = await axios.get(
          `${API_CATEGORIES_URL}/fetch`
        );
        setCategories(categoryResponse.data);
      } catch (error) {
        console.error("Error fetching categories", error);
      }
    };

    fetchCategoriesAndSubcategories();
  }, []);

  type Field = {
    label: string;
    value: string;
    type: "text" | "number";
  };
  type Operator = { label: string; value: string };

  const fields: Field[] = [
    { label: "Transaction Title", value: "transaction.title", type: "text" },
    {
      label: "Transaction Amount",
      value: "transaction.amount",
      type: "number",
    },
    { label: "Category", value: "category.parentId", type: "text" },
    { label: "SubCategory ", value: "category.id", type: "text" },
  ];

  const operators: Record<"text" | "number", Operator[]> = {
    text: [{ label: "LIKE", value: "LIKE" }],
    number: [
      { label: "=", value: "=" },
      { label: ">=", value: ">=" },
      { label: "<=", value: "<=" },
    ],
  };
  const dateOptions = [
    { label: "1 Year", value: "1yr" },
    { label: "2 Years", value: "2yr" },
    { label: "3 Years", value: "3yr" },
    // { label: "1 - 3 Years", value: "1-3yr" },
  ];

  const handleAddFilter = () => {
    setFilters([
      ...filters,
      {
        field: "",
        operator: "",
        value: "",
        logicalOperator: "AND",
      },
    ]);
  };

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, selected: SingleValue<OptionType>) => {
    if (!selected) return;
    setFilters((prevFilters) => {
      return prevFilters.map((filter, i) => {
        if (i !== index) return filter;

        const previousField = fields.find((f) => f.value === filter.field);
        const newField = fields.find((f) => f.value === selected.value);

        const previousType = previousField?.type;
        const newType = newField?.type;

        let updatedOperator = filter.operator;

        // If the type changed or operator is invalid for the new type, reset operator
        if (
          previousType !== newType ||
          !operators[newType!].some((op) => op.value === filter.operator)
        ) {
          updatedOperator = operators[newType!][0].value; // default operator for new type
        }

        return {
          ...filter,
          field: selected.value,
          operator: updatedOperator,
          value: "",
        };
      });
    });
  };

  const handleOperatorChange = (index: number, selected: SingleValue<OptionType>) => {
    if (!selected) return;
    setFilters((prevFilters) =>
      prevFilters.map((filter, i) =>
        i === index ? { ...filter, operator: selected.value } : filter
      )
    );
  };

  const handleCategoryOrSubcategoryChange = (
    index: number,
    selected: SingleValue<OptionType>
  ) => {
    setFilters((prevFilters) =>
      prevFilters.map((filter, i) =>
        i === index
          ? { ...filter, field: filter.field, value: selected?.value || "" }
          : filter
      )
    );
  };

  const handleValueChange = (index: number, value: string) => {
    const updatedFilters = [...filters];
    updatedFilters[index].value = value;
    setFilters(updatedFilters);
  };

  const handleSearch = async () => {
    setError(null);

    // Check if all filter values are filled
    if (filters.some((filter) => !filter.value)) {
      setError("Please fill in all filter values.");
      return;
    }

    // NOT a security boundary — the browser is untrusted, so anyone can call
    // the API directly and skip this entirely. Real protection against
    // injection has to be server-side (parameterized queries / an ORM that
    // never string-concatenates raw SQL). This just strips characters that
    // would otherwise look odd in a search field, for UX only.
    const sanitizedFilters = filters.map((filter) => ({
      ...filter,
      value: filter.value.replace(/['";<>-]/g, ""),
    }));

    const today = new Date();
    const dateFilters = [];

    // Handle date range selection
    if (selectedDateValue) {
      const fromDate = new Date();
      const toDate = new Date();

      switch (selectedDateValue) {
        case "1yr":
          fromDate.setFullYear(today.getFullYear() - 1);
          toDate.setFullYear(today.getFullYear());
          break;
        case "2yr":
          fromDate.setFullYear(today.getFullYear() - 2);
          toDate.setFullYear(today.getFullYear());
          break;
        case "3yr":
          fromDate.setFullYear(today.getFullYear() - 3);
          toDate.setFullYear(today.getFullYear());
          break;
        case "1-3yr":
          fromDate.setFullYear(today.getFullYear() - 3);
          toDate.setFullYear(today.getFullYear() - 1);
          break;
        default:
          break;
      }

      // Add the date range filter to the dateFilters array.
      // Built from local calendar date parts rather than toISOString() —
      // converting through UTC can roll the date back a day for users in a
      // positive UTC offset (e.g. IST), silently excluding "today" from the
      // range near midnight local time.
      dateFilters.push(
        `transaction.date >= '${toLocalDateString(
          fromDate
        )}' AND transaction.date <= '${toLocalDateString(toDate)}'`
      );
    }

    // Build the filter query dynamically from the selected filters
    const filterQuery = sanitizedFilters
      .map((filter) => {
        const fieldType = fields.find(
          (field) => field.value === filter.field
        )?.type;
        let value = fieldType === "text" ? `'${filter.value}'` : filter.value;
        let operator = filter.operator;

        if (filter.field === "transaction.title") {
          // Apply LIKE operator for title field
          operator = "LIKE";
          value = `'${filter.value}'`;
        }

        if (
          filter.field === "category.id" ||
          filter.field === "category.parentId"
        ) {
          // Category/subcategory values are exact IDs from a select, not a
          // partial-text search — the backend's query parser only matches
          // these fields with "=", not "LIKE".
          operator = "=";
        }

        if (filter.field === "transaction.date") {
          operator = ">=";
          value = `'${filter.value}'`; // Assuming the date filter value is already formatted correctly
        }

        return `${filter.field} ${operator} ${value}`;
      })
      .join(" AND ");

    // Combine all dynamic filters: filterQuery and dateFilters
    const fullQuery = [
      filterQuery, // Contains all other dynamic filters
      ...dateFilters, // Includes date filter if present
    ]
      .filter(Boolean) // Filter out any empty or undefined filters
      .join(" AND "); // Join all conditions with AND

    // Pass the dynamically generated query to your search result handler
    onSearchResult(fullQuery); // This will pass the query to the handler
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };
  const categoryOptions = categories.reduce<OptionType[]>((acc, category) => {
    if (category.parentId) {
      acc.push({ label: category.name, value: category.id });
    }

    return acc;
  }, []);

  const parentCategoryOptions = categories.reduce<OptionType[]>((acc, category) => {
    if (category.parentId) {
      const parentCategory = categories.find(
        (cat) => cat.id === category.parentId
      );
      if (
        parentCategory &&
        !acc.some((item) => item.value === parentCategory.id)
      ) {
        acc.push({
          label: parentCategory.name,
          value: parentCategory.id,
        });
      }
    }
    return acc;
  }, []);

  return (
    <div className="container mt-4">
      <Card className="p-5">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
          Search
        </h2>
        <div className="flex flex-col gap-4">
          {filters.map((filter, index) => {
            const fieldType: keyof typeof operators =
              (fields.find((field) => field.value === filter.field)
                ?.type as keyof typeof operators) || "text";

            return (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 rounded-md border border-border bg-surface-alt/40 p-3 sm:grid-cols-2 md:grid-cols-5"
              >
                {!(filters.length > 1 && index > 0) && (
                  <div>
                    <label
                      htmlFor={`date-range-select-${index}`}
                      className="sr-only"
                    >
                      Date range
                    </label>
                    <Select
                      inputId={`date-range-select-${index}`}
                      classNamePrefix="rs"
                      aria-label="Select date range"
                      options={dateOptions}
                      placeholder="Select Date Filter"
                      value={dateOptions.find(
                        (option) => option.value === selectedDateValue
                      )}
                      onChange={(selected: SingleValue<OptionType>) => {
                        setSelectedDateValue(selected?.value || null);
                      }}
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor={`filter-field-select-${index}`}
                    className="sr-only"
                  >
                    Field
                  </label>
                  <Select
                    inputId={`filter-field-select-${index}`}
                    classNamePrefix="rs"
                    aria-label="Select field"
                    options={fields}
                    value={fields.find((field) => field.value === filter.field)}
                    onChange={(selected) => handleFieldChange(index, selected)}
                    placeholder="Select Field"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`filter-operator-select-${index}`}
                    className="sr-only"
                  >
                    Operator
                  </label>
                  <Select
                    inputId={`filter-operator-select-${index}`}
                    classNamePrefix="rs"
                    aria-label="Select operator"
                    options={operators[fieldType]}
                    value={operators[fieldType].find(
                      (op) => op.value === filter.operator
                    )}
                    onChange={(selected) =>
                      handleOperatorChange(index, selected)
                    }
                    placeholder="Select Operator"
                  />
                </div>
                <div>
                  {filter.field === "category.id" && (
                    <Select
                      classNamePrefix="rs"
                      aria-label="Select category or subcategory"
                      options={categoryOptions}
                      onChange={(selected) =>
                        handleCategoryOrSubcategoryChange(index, selected)
                      }
                      placeholder="Select Category or Subcategory"
                      isClearable
                    />
                  )}

                  {filter.field === "category.parentId" && (
                    <Select
                      classNamePrefix="rs"
                      aria-label="Select parent category"
                      options={parentCategoryOptions}
                      onChange={(selected) =>
                        handleCategoryOrSubcategoryChange(index, selected)
                      }
                      placeholder="Select Parent Category"
                      isClearable
                    />
                  )}

                  {!["category.id", "category.parentId"].includes(
                    filter.field
                  ) && (
                    <>
                      <label
                        htmlFor={`filter-value-${index}`}
                        className="sr-only"
                      >
                        Filter value
                      </label>
                      <Input
                        id={`filter-value-${index}`}
                        type={fieldType === "number" ? "number" : "text"}
                        value={filter.value}
                        onChange={(e) =>
                          handleValueChange(index, e.target.value)
                        }
                        onKeyDown={(e) => handleKeyDown(e)}
                        placeholder="Value"
                      />
                    </>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={handleAddFilter}
                  >
                    <Plus className="h-4 w-4" />
                    Add Filter
                  </Button>
                  {filters.length > 1 && index > 0 && (
                    <Button
                      type="button"
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleRemoveFilter(index)}
                      aria-label={`Remove filter ${index + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" onClick={handleSearch}>
            <Search className="h-4 w-4" />
            Search
          </Button>
          <Button type="button" variant="secondary" onClick={clearSearch}>
            Clear
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default TransactionFilter;
