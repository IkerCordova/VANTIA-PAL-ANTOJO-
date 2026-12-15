import { deleteRow } from '@/app/actions/admin/content';
import { ActionForm } from './ActionForm';

export function DeleteButton({ table, id, label = 'Eliminar', confirm = '¿Eliminar definitivamente?' }: { table: string; id: string; label?: string; confirm?: string }) {
  return (
    <ActionForm action={deleteRow} submit={label} variant="line" inline confirm={confirm}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
    </ActionForm>
  );
}
