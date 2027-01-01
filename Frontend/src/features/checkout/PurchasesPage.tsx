import { Link } from 'react-router';
import { api } from '../../shared/api';
import { longDate, money } from '../../shared/format';
import { Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';

interface Payment {
  id: string;
  title: string;
  quantity: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

const STATUS: Record<string, string> = {
  PENDING: 'Aguardando pagamento',
  APPROVED: 'Pago',
  REJECTED: 'Recusado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
  IN_PROCESS: 'Em análise',
  IN_MEDIATION: 'Em disputa',
  CHARGED_BACK: 'Estornado',
};

export function PurchasesPage() {
  useTitle('Compras');
  const { data, error, reload } = useLoad(() => api<Payment[]>('/payments/user/history'), 'purchases');

  return (
    <div className="panel">
      <h1>Suas compras</h1>
      {error && <Problem error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !data.length && (
        <div className="notice">
          <p>Você ainda não comprou nada.</p>
          <Link className="link" to="/loja">
            Ver a loja
          </Link>
        </div>
      )}
      <ul className="rows">
        {data?.map((payment) => (
          <li key={payment.id}>
            <div className="row-main">
              <strong>{payment.title}</strong>
              <span>
                {payment.quantity} {payment.quantity === 1 ? 'unidade' : 'unidades'}, {longDate(payment.createdAt)}
              </span>
            </div>
            <div className="row-end">
              <strong>{money(payment.totalAmount)}</strong>
              <span>{STATUS[payment.status] ?? payment.status}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
