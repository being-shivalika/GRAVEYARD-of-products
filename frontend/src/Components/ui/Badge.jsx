import { getStatusStyle } from '../../types/constants';

export default function Badge({ children, status, className = '' }) {
  const styles = {
    heaven: 'bg-[#D3E5D0] text-[#2E442A] border-[#B4CFB0]',
    limbo: 'bg-[#F2E4AE] text-[#4D401E] border-[#DECB86]',
    building: 'bg-[#D0E2F2] text-[#263D52] border-[#B0CAE2]',
    archived: 'bg-[#EBCFD7] text-[#562C37] border-[#DAB4C0]',
    product: 'bg-[#DCCCF2] text-[#3A2E4D] border-[#C5AEE5]',
    experiment: 'bg-[#EBCFD7] text-[#562C37] border-[#DAB4C0]',
    hackathon: 'bg-[#F2E4AE] text-[#4D401E] border-[#DECB86]',
  };

  const style = styles[status?.toLowerCase()] || getStatusStyle(status);

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium border whitespace-nowrap ${style} ${className}`}>
      {children}
    </span>
  );
}
