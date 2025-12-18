
'use client';

import { Edit, Edit2 } from 'lucide-react';
import { Button } from '../ui/button';
import { EditUserDialog } from '../edit-user-dialog';
import { UserData } from '../users-table';

interface EditClientButtonWrapperProps {
    user: UserData;
}

export function EditClientButtonWrapper({ user }: EditClientButtonWrapperProps) {
    return (
        <EditUserDialog userToEdit={user}>
             <Button variant="outline">
                <Edit className="mr-2 h-4 w-4" />
                Edit Client
            </Button>
        </EditUserDialog>
    );
}

