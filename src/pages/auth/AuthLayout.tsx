import React from "react";
import { Wallet } from "lucide-react";
import { Card } from "../../components/ui/card";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  description,
  children,
  footer,
}) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-xl font-bold text-primary">
            <Wallet className="h-6 w-6" />
            DailyExp
          </div>
          <h1 className="text-lg font-semibold text-foreground">{title}</h1>
          <p className="text-sm text-muted">{description}</p>
        </div>
        <Card className="p-6">{children}</Card>
        {footer && (
          <div className="mt-4 text-center text-sm text-muted">{footer}</div>
        )}
      </div>
    </div>
  );
};

export default AuthLayout;
