import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <FileQuestion className="size-6" />
          </div>
          <CardTitle className="text-xl font-bold">Page not found</CardTitle>
          <CardDescription>
            The page or enquiry link you opened does not exist or has moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5 sm:flex-row">
          <Link href="/login" className={buttonVariants({ className: 'h-11 flex-1' })}>
            Sign in
          </Link>
          <Link
            href="/demo"
            className={buttonVariants({
              variant: 'outline',
              className: 'h-11 flex-1',
            })}
          >
            Try 7-day demo
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
