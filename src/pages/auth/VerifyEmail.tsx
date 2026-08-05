import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { verifyEmailRequest } from "../../services/api";
import AuthLayout from "./AuthLayout";
import { Button } from "../../components/ui/button";

type Status = "loading" | "success" | "error";

const VerifyEmail: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("");
  // The verification token is one-time-use (correctly, by design — the
  // backend clears it after a successful call). React 18 StrictMode
  // deliberately double-invokes effects in dev to surface exactly this
  // class of bug: without this guard, the effect fires the request twice,
  // the first call succeeds and consumes the token, and the second call
  // fails with "invalid/expired" — whichever response resolves last wins
  // the UI state, so a real success could display as a failure.
  const hasRequested = useRef(false);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("This verification link is missing its token.");
      return;
    }
    if (hasRequested.current) return;
    hasRequested.current = true;

    const verify = async () => {
      try {
        await verifyEmailRequest(token);
        setStatus("success");
      } catch (err) {
        setStatus("error");
        if (axios.isAxiosError(err) && err.response) {
          setMessage(err.response.data.message || "This link is invalid or has expired.");
        } else {
          setMessage("Something went wrong. Please try again.");
        }
      }
    };
    verify();
  }, [token]);

  return (
    <AuthLayout title="Email verification" description="">
      <div className="flex flex-col items-center gap-4 text-center">
        {status === "loading" && (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted">Verifying your email...</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm text-foreground">
              Your email has been verified. You can now log in.
            </p>
            <Button asChild>
              <Link to="/login">Log in</Link>
            </Button>
          </>
        )}
        {status === "error" && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <XCircle className="h-6 w-6" />
            </div>
            <p className="text-sm text-foreground">{message}</p>
            <Button asChild variant="secondary">
              <Link to="/login">Back to login</Link>
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default VerifyEmail;
