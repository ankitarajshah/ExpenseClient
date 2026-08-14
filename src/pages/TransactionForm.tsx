import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import CreatableSelect from "react-select/creatable";
import moment from "moment";
import { motion } from "framer-motion";
import { AlertTriangle, Loader2 } from "lucide-react";
import CategoryManager from "../components/CategoryManager/CategoryManager";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Select from "react-select";
import type { SingleValue, MultiValue } from "react-select";
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  API_TRANSACTIONS_URL,
  API_ACCOUNTS_URL,
  API_PERSONS_URL,
  API_TAGS_URL,
} from "../services/api";

type Account = {
  id: string;
  name: string;
  accNumber: string;
};

type Person = {
  id: string;
  name: string;
};

type Tag = {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
};

// react-select option shapes — each select either returns an existing
// option (`value`/`label` set) or a freshly-typed new one (`label` set,
// `__isNew__` true), so `tags`/`accountId`/`personId` in FormData below
// actually hold these objects, not plain id strings.
type TagOption = { value?: string; label?: string; id?: string; __isNew__?: boolean };
type PersonOption = { value?: string; label?: string; __isNew__?: boolean };
type AccountOption = { value?: string; label?: string; __isNew__?: boolean };
type TransactionTypeOption = { value: string; label: string };

type FormData = {
  title: string;
  amount: number | null | undefined;
  status: string;
  categoryId: string | null;
  date: string;
  transactionType: string | null;
  tags: readonly TagOption[];
  accountId: string | null;
  personId: string | null;
};

type TransactionFormProps = {
  onTransactionUpdated: () => void;
  onSuccess: () => void;
  setShowTabs: (value: boolean) => void;
  setIsInFormMode: (value: boolean) => void;
};

const optionstrans = [
  { value: "Credit", label: "Credit" },
  { value: "Debit", label: "Debit" },
];

const TransactionForm: React.FC<TransactionFormProps> = ({
  onTransactionUpdated,
  onSuccess,
  setShowTabs,
  setIsInFormMode,
}) => {
  const { id: transactionId } = useParams();
  const [formData, setFormData] = useState<FormData>({
    title: "",
    amount: undefined,
    categoryId: "",
    date: moment(new Date()).format("YYYY-MM-DD"),
    transactionType: "",
    accountId: null,
    personId: "",
    status: "",
    tags: [],
  });

  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (transactionId && amountRef.current) {
      amountRef.current.focus();
    }
    if (!transactionId && titleInputRef.current) {
      titleInputRef.current.focus(); // Focus when modal/form shows
    }
  }, [transactionId]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [accountsData, personsData, tagsData] = await Promise.all([
          axios.get(API_ACCOUNTS_URL),
          axios.get(API_PERSONS_URL),
          axios.get(API_TAGS_URL),
        ]);

        setAccounts(accountsData.data);
        setPersons(personsData.data);
        setTags(tagsData.data);

        if (transactionId) {
          const transactionResponse = await axios.get(
            `${API_TRANSACTIONS_URL}/${transactionId}`
          );

          const transaction = transactionResponse.data.transaction;

          if (transaction) {
            setFormData({
              title: transaction.title,
              amount: transaction.amount,
              categoryId: transaction.categoryId,
              date: moment.utc(transaction.date).format("YYYY-MM-DD"),
              transactionType: transaction.transactionType,
              tags:
                transaction?.tags?.length > 0
                  ? transaction?.tags?.map((d: Tag) => ({
                      value: d?.id,
                      label: d?.title,
                    }))
                  : [],
              accountId: transaction.accountId,
              personId: transaction.personId,
              status: transaction.status,
            });
          } else {
            toast.error("No transaction found");
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        setError("Failed to fetch data.");
      }
    };

    fetchData();
  }, [transactionId]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTagSelectChange = async (selected: MultiValue<TagOption> = []) => {
    try {
      if (selected?.some((d) => d?.__isNew__)) {
        const responses = await axios.post(API_TAGS_URL, {
          title: selected?.find((d) => d?.__isNew__)?.label,
        });
        if (responses?.data) {
          const updated = {
            ...formData,
            tags: selected?.map((item) => {
              if (item?.__isNew__) {
                return {
                  label: responses?.data?.title,
                  value: responses?.data?.id,
                  id: responses?.data?.id,
                };
              }
              return item;
            }),
          };
          setTags((pre) => [
            ...pre,
            {
              title: responses?.data?.title,
              id: responses?.data?.id,
            },
          ]);
          setFormData(updated);
        }
      } else {
        setFormData({
          ...formData,
          tags: selected || [],
        });
      }
    } catch (error) {
      console.error("Error in handleTagSelectChange:", error);
      setError("An unexpected error occurred while updating tags.");
    }
  };
  const handlePersonSelectChange = async (selected: SingleValue<PersonOption>) => {
    try {
      if (selected?.__isNew__) {
        const response = await axios.post(API_PERSONS_URL, {
          name: selected.label,
        });

        if (response?.data) {
          setPersons((prev) => [
            ...prev,
            { name: response.data.name, id: response.data.id },
          ]);
          setFormData((prev) => ({
            ...prev,
            personId: response.data.id,
          }));
        }
      } else {
        setFormData((prev) => ({
          ...prev,
          personId: selected?.value || null,
        }));
      }
    } catch (error) {
      console.error("Error in handlePersonSelectChange:", error);
      setError("An error occurred while updating the person.");
    }
  };

  const handleTypeChange = (selectedOption: SingleValue<TransactionTypeOption>) => {
    setFormData({
      ...formData,
      transactionType: selectedOption ? selectedOption.value : "",
    });
  };

  const handleAccountSelectChange = async (selected: SingleValue<AccountOption>) => {
    try {
      if (selected?.__isNew__) {
        const accNumber = prompt(
          "Please enter the account number for the new account:"
        );

        if (!accNumber) {
          toast.error("Account number is required.");

          return;
        }

        const response = await axios.post(API_ACCOUNTS_URL, {
          name: selected.label,
          accNumber,
        });

        if (response?.data) {
          setAccounts((prev) => [
            ...prev,
            {
              name: response.data.name,
              id: response.data.id,
              accNumber: response.data.accNumber,
            },
          ]);

          setFormData((prev) => ({
            ...prev,
            accountId: response.data.id,
          }));
        }
      } else {
        setFormData((prev) => ({
          ...prev,
          accountId: selected?.value || null,
        }));
      }
    } catch (error) {
      console.error("Error in handleAccountSelectChange:", error);
      setError("An error occurred while updating the account.");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.title || !formData.title.trim()) {
      toast.error("Title is required.");
      return;
    }

    if (!formData.categoryId) {
      toast.error("Category and Subcategory is required.");
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      toast.error("Amount should be grater than 0.");
      return;
    }
    if (formData.personId && !formData.transactionType) {
      toast.error("Transaction type is required.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const method = transactionId ? "put" : "post";
      const url = transactionId
        ? `${API_TRANSACTIONS_URL}/${transactionId}`
        : API_TRANSACTIONS_URL;

      await axios[method](url, {
        title: formData.title,
        amount: formData.amount,
        categoryId: formData.categoryId,
        accountId: formData.accountId || null,
        personId: formData.personId || null,
        date: formData.date,
        transactionType: formData.transactionType || null,
        tags: formData.tags,
        status: formData.status,
      });

      toast.success(
        transactionId
          ? "Transaction updated successfully!"
          : "Transaction created successfully!"
      );

      onTransactionUpdated();

      setFormData({
        title: "",
        amount: 0,
        categoryId: "",
        date: moment(new Date()).format("YYYY-MM-DD"),
        transactionType: "",
        tags: [],
        accountId: null,
        personId: "",
        status: "",
      });

      onSuccess();
      setIsInFormMode(false);
      setShowTabs(true);
    } catch (error) {
      console.error("Error submitting transaction:", error);
      // Every other form in the app (Budget/Goal/Account) toasts on save
      // failure — this only set the inline banner below, so a failed save
      // here was easy to miss if the banner scrolled out of view.
      if (axios.isAxiosError(error) && error.response) {
        const message = `Failed to submit transaction: ${error.response.data.message}`;
        setError(message);
        toast.error(message);
      } else {
        setError("Failed to submit transaction.");
        toast.error("Failed to submit transaction.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMarkLater = async () => {
    if (!transactionId) return;

    if (!formData.title || !formData.title.trim()) {
      toast.error("Title is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Submit the current in-progress edits (title/amount/category/etc.)
      // rather than just flipping status — a bare {status:"later"} PUT would
      // silently discard anything the user typed in this form before
      // deciding they're not ready to complete the transaction yet.
      await axios.put(`${API_TRANSACTIONS_URL}/${transactionId}`, {
        title: formData.title,
        amount: formData.amount || null,
        categoryId: formData.categoryId || null,
        accountId: formData.accountId || null,
        personId: formData.personId || null,
        date: formData.date,
        transactionType: formData.transactionType || null,
        tags: formData.tags,
        status: "later",
      });

      toast.success("Transaction moved to 'Later' successfully!");
      onTransactionUpdated();
      onSuccess();
      setIsInFormMode(false);
      setShowTabs(true);
    } catch (error) {
      console.error("Error moving transaction to later:", error);
      setError("Failed to update transaction status.");
      toast.error("Error updating transaction.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToListing = () => {
    setIsInFormMode(false);
    setShowTabs(true);
    const backToList = localStorage.getItem("tabc");
    navigate(`/${backToList}`);
  };

  return (
    <div className="container mt-4 col-md-8 col-lg-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="mb-4">
          <h1 className="text-xl font-semibold text-foreground mb-1">
            {transactionId ? "Edit Transaction" : "Add Transaction"}
          </h1>
          <p className="text-sm text-muted">
            Fields marked <span className="text-danger">*</span> are
            required.
          </p>
        </div>

        {loading && (
          <div className="mb-3 flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving transaction...
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Card className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Basic
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="formTitle">
                  Title <span className="text-danger">*</span>
                </Label>
                <Input
                  id="formTitle"
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Title"
                  disabled={loading}
                  ref={titleInputRef}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="formDate">Date</Label>
                <Input
                  id="formDate"
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  disabled={loading}
                  max={moment().format("YYYY-MM-DD")}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="formAmount">
                  Amount <span className="text-danger">*</span>
                </Label>
                <Input
                  id="formAmount"
                  type="number"
                  name="amount"
                  value={formData.amount ?? ""}
                  onChange={handleInputChange}
                  placeholder="Amount"
                  disabled={loading}
                  ref={amountRef}
                  min="0"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label>
                  Category <span className="text-danger">*</span>
                </Label>
                <CategoryManager
                  onSelectCategory={(selectedCategoryId) =>
                    setFormData((prev) => ({
                      ...prev,
                      categoryId: selectedCategoryId,
                    }))
                  }
                  categoryId={formData.categoryId}
                  transactionId={transactionId}
                />
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Credit
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Person</Label>
                <CreatableSelect
                  classNamePrefix="rs"
                  aria-label="Select or create a person"
                  isClearable
                  value={
                    formData.personId
                      ? {
                          label: persons.find(
                            (p) => p.id === formData.personId
                          )?.name,
                          value: formData.personId,
                        }
                      : null
                  }
                  options={persons.map((person) => ({
                    label: person.name,
                    value: person.id,
                  }))}
                  onChange={handlePersonSelectChange}
                  isDisabled={loading}
                  placeholder="Select or create a person"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Type</Label>
                <Select
                  classNamePrefix="rs"
                  aria-label="Select transaction type"
                  name="type"
                  onChange={handleTypeChange}
                  value={
                    optionstrans.find(
                      (option) => option.value === formData.transactionType
                    ) || null
                  }
                  options={optionstrans}
                  isClearable={true}
                  placeholder="Select a Type of transaction"
                  isDisabled={loading}
                />
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Report
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Tags</Label>
                <CreatableSelect
                  classNamePrefix="rs"
                  aria-label="Select or create tags"
                  isMulti
                  options={tags.map((tag) => ({
                    label: tag.title,
                    value: tag.id,
                  }))}
                  value={formData?.tags}
                  onChange={(selected) => {
                    handleTagSelectChange(selected);
                  }}
                  placeholder="Select or create Tags"
                  isDisabled={loading}
                  isClearable
                />
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Other / Advanced
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Account</Label>
                <CreatableSelect
                  classNamePrefix="rs"
                  aria-label="Select or create an account"
                  isClearable
                  value={
                    formData.accountId
                      ? {
                          label: accounts.find(
                            (account) => account.id === formData.accountId
                          )?.name,
                          value: formData.accountId,
                        }
                      : null
                  }
                  options={accounts.map((account) => ({
                    label: account.name,
                    value: account.id,
                  }))}
                  onChange={handleAccountSelectChange}
                  isDisabled={loading}
                  placeholder="Select or create an account"
                />
              </div>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading
                ? "Loading..."
                : transactionId
                ? "Update Transaction"
                : "Add Transaction"}
            </Button>

            <div className="flex gap-2">
              {transactionId && formData.status !== "later" && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={loading}
                  onClick={handleMarkLater}
                >
                  Handle Later
                </Button>
              )}

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  onSuccess();
                  handleBackToListing();
                }}
              >
                Back to listing
              </Button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default TransactionForm;
