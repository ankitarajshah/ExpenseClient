import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Form, Button, Alert, Spinner } from "react-bootstrap";
import CreatableSelect from "react-select/creatable";
import moment from "moment";
import CategoryManager from "../components/CategoryManager/CategoryManager";
import "../App.css";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Select from "react-select";
import { useNavigate, useParams } from "react-router-dom";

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

type FormData = {
  title: string;
  amount: number | null | undefined;
  status: string;
  categoryId: string;
  date: string;
  transactionType: string | null;
  tags: string[];
  accountId: string | null;
  personId: string | null;
};

type TransactionFormProps = {
  transactionId?: string;
  onTransactionUpdated: () => void;
  onHandleLater: (id: string) => Promise<void>;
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
  onHandleLater,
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

  const [categories, setCategories] = useState<any[]>([]);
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
        const [accountsData, personsData, tagsData, categoriesData] =
          await Promise.all([
            axios.get("http://localhost:8000/api/accounts"),
            axios.get("http://localhost:8000/api/persons"),
            axios.get("http://localhost:8000/api/tags"),
            axios.get("http://localhost:8000/api/categories"),
          ]);

        setAccounts(accountsData.data);
        setPersons(personsData.data);
        setTags(tagsData.data);
        setCategories(categoriesData.data);

        if (transactionId) {
          const transactionResponse = await axios.get(
            `http://localhost:8000/api/transactions/${transactionId}`
          );

          const transaction = transactionResponse.data.transaction;

          if (transaction) {
            setFormData({
              title: transaction.title,
              amount: transaction.amount,
              categoryId: transaction.categoryId,
              date: moment(transaction.date).format("YYYY-MM-DD"),
              transactionType: transaction.transactionType,
              tags:
                transaction?.tags?.length > 0
                  ? transaction?.tags?.map((d: any) => ({
                      value: d?.id,
                      label: d?.title,
                    }))
                  : [],
              accountId: transaction.accountId,
              personId: transaction.personId,
              status: "completed",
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

  const handleTagSelectChange = async (selected: any = []) => {
    try {
      if (selected?.some((d: any) => d?.__isNew__)) {
        const responses = await axios.post("http://localhost:8000/api/tags", {
          title: selected?.find((d: any) => d?.__isNew__)?.label,
        });
        if (responses?.data) {
          const updated = {
            ...formData,
            tags: selected?.map((item: any, index: any) => {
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
  const handlePersonSelectChange = async (selected: any) => {
    try {
      if (selected?.__isNew__) {
        const response = await axios.post("http://localhost:8000/api/persons", {
          name: selected.label,
        });

        if (response?.data) {
          const newPerson = {
            label: response.data.name,
            value: response.data.id,
          };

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

  const handleTypeChange = (selectedOption: any) => {
    setFormData({
      ...formData,
      transactionType: selectedOption ? selectedOption.value : "",
    });
  };

  const handleAccountSelectChange = async (selected: any) => {
    try {
      if (selected?.__isNew__) {
        const accNumber = prompt(
          "Please enter the account number for the new account:"
        );

        if (!accNumber) {
          alert("Account number is required.");

          return;
        }

        const response = await axios.post(
          "http://localhost:8000/api/accounts",
          {
            name: selected.label,
            accNumber,
          }
        );

        if (response?.data) {
          const newAccount = {
            label: response.data.name,
            value: response.data.id,
          };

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
          accountId: selected?.value || [],
        }));
      }
    } catch (error) {
      console.error("Error in handleAccountSelectChange:", error);
      setError("An error occurred while updating the account.");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.title) {
      toast.error("Title is required.");
      return;
    }

    if (transactionId) {
      if (!formData.title.trim()) {
        toast.error("Title is required.");
        return;
      }

      if (!formData.categoryId) {
        toast.error("Category and Subcategory is required.");
        return;
      }
      if (!formData.amount) {
        toast.error("Amount should be grater than 0.");
        return;
      }
      if (formData.personId && !formData.transactionType) {
        toast.error("Transaction type is required.");
        return;
      }
    }
    setLoading(true);
    setError(null);

    try {
      const method = transactionId ? "put" : "post";
      const url = transactionId
        ? `http://localhost:8000/api/transactions/${transactionId}`
        : "http://localhost:8000/api/transactions";

      const response = await axios[method](url, {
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
        accountId: "",
        personId: "",
        status: "",
      });

      onSuccess();
      setIsInFormMode(false);
      setShowTabs(true);
    } catch (error) {
      console.error("Error submitting transaction:", error);
      if (axios.isAxiosError(error) && error.response) {
        setError(
          `Failed to submit transaction: ${error.response.data.message}`
        );
      } else {
        setError("Failed to submit transaction.");
      }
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
      <div className="justify-content-center">
        <div>
          <div className="my-2">
            <h5 className="text-left">
              {transactionId ? "Edit Transaction" : "Add Transaction"}
            </h5>
          </div>
          {loading && <Spinner animation="border" variant="primary" />}
          {error && <Alert variant="danger">{error}</Alert>}

          <div className="">
            <Form onSubmit={handleSubmit} className="pt-3">
              <fieldset className="transaction-box position-relative mb-4">
                <legend className="transaction-title">Basic</legend>
                <div className="row">
                  <div className="col-md-6 col-sm-12 mb-2">
                    <Form.Group controlId="formTitle" className="mb-3">
                      <Form.Label>Title:</Form.Label>
                      <Form.Control
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="Title"
                        size="sm"
                        disabled={loading}
                        ref={titleInputRef}
                      />
                    </Form.Group>
                  </div>
                  <div className="col-md-6 col-sm-12 mb-2">
                    <Form.Group controlId="formDate" className="mb-3">
                      <Form.Label>Date:</Form.Label>
                      <Form.Control
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        placeholder="date"
                        size="sm"
                        disabled={loading}
                        max={new Date().toISOString().split("T")[0]}
                      />
                    </Form.Group>
                  </div>
                  <div className="col-md-6 col-sm-12 mb-2">
                    <Form.Group controlId="formAmount">
                      <Form.Label>Amount:</Form.Label>
                      <Form.Control
                        type="number"
                        name="amount"
                        value={formData.amount ?? ""}
                        onChange={handleInputChange}
                        placeholder="Amount"
                        size="sm"
                        disabled={loading}
                        ref={amountRef}
                        min="0"
                      />
                    </Form.Group>
                  </div>
                  <div className="col-md-12 col-sm-12 mb-3">
                    <Form.Group controlId="formCategory">
                      <Form.Label>Category:</Form.Label>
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
                    </Form.Group>
                  </div>
                </div>
              </fieldset>
              <fieldset className="transaction-box position-relative mb-4">
                <legend className="transaction-title">Credit</legend>
                <div className="row">
                  <div className="col-md-6 col-sm-12">
                    <Form.Group controlId="formPerson" className="mb-3">
                      <Form.Label>Person:</Form.Label>
                      <CreatableSelect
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
                    </Form.Group>
                  </div>
                  <div className="col-md-6 col-sm-12">
                    <Form.Group controlId="formType">
                      <Form.Label>Type:</Form.Label>

                      <Select
                        name="type"
                        onChange={handleTypeChange}
                        value={
                          optionstrans.find(
                            (option) =>
                              option.value === formData.transactionType
                          ) || null
                        }
                        options={optionstrans}
                        isClearable={true}
                        placeholder="Select a Type of transaction"
                        isDisabled={loading}
                      />
                    </Form.Group>
                  </div>
                </div>
              </fieldset>

              <fieldset className="transaction-box position-relative mb-4">
                <legend className="transaction-title">Report</legend>
                <div className="row">
                  <Form.Group
                    controlId="formTags"
                    className="mb-3 col-md-6 col-sm"
                  >
                    <Form.Label>Tags:</Form.Label>
                    <CreatableSelect
                      isMulti
                      options={(tags as any)?.map((tag: any) => ({
                        label: tag?.title,
                        value: tag?.id,
                      }))}
                      value={formData?.tags}
                      onChange={(selected) => {
                        handleTagSelectChange(selected);
                      }}
                      placeholder="Select or create Tags"
                      isDisabled={loading}
                      isClearable
                    />
                  </Form.Group>
                </div>
              </fieldset>

              <fieldset className="transaction-box position-relative mb-4">
                <legend className="transaction-title">Other/Advance</legend>
                <div className="row">
                  <Form.Group
                    controlId="formAccount"
                    className="mb-3 col-md-6 col-sm"
                  >
                    <Form.Label>Account:</Form.Label>
                    <CreatableSelect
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
                  </Form.Group>
                </div>
              </fieldset>

              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="transaction-btn ">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={loading}
                    className="d-block mx-auto"
                  >
                    {loading
                      ? "Loading..."
                      : transactionId
                      ? "Update Transaction"
                      : "Add Transaction"}
                  </Button>
                </div>

                <div className="gap-2 d-flex">
                  {transactionId && formData.status !== "later" && (
                    <>
                      <Button
                        variant="outline-primary"
                        onClick={() => {
                          onHandleLater(transactionId);
                        }}
                      >
                        Handle Later
                      </Button>
                    </>
                  )}

                  <Button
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
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionForm;
