
import { getPestTypesAction } from "@/app/actions";
import { CreatePestForm } from "@/components/create-pest-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

export default async function CreatePestPage() {
    const { pestTypes, error } = await getPestTypesAction();

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error Loading Data</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        );
    }

    return (
        <CreatePestForm pestTypes={pestTypes || []} />
    );
}

