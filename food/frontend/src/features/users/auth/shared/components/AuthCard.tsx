import React from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../../shared/components/ui/card';

interface AuthCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export const AuthCard: React.FC<AuthCardProps> = ({ title, description, children }) => {
  return (
    <Card shadow="lg" className="mx-auto w-full max-w-md shadow-primary/10">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-semibold text-foreground">{title}</CardTitle>
        <CardDescription className="text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
};
