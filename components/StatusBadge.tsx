import React from 'react';
import { ShipmentStatus } from '../types';

export const StatusBadge: React.FC<{ status: ShipmentStatus }> = ({ status }) => {
  const getColors = (s: ShipmentStatus) => {
    switch (s) {
      case ShipmentStatus.DELIVERED:
        return 'bg-green-100 text-green-800 border border-green-200';
      case ShipmentStatus.PENDING:
        return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
      case ShipmentStatus.IN_TRANSIT:
        return 'bg-blue-100 text-blue-800 border border-blue-200';
      case ShipmentStatus.RETURNED:
        return 'bg-red-100 text-red-800 border border-red-200';
      case ShipmentStatus.PICKED_UP:
        return 'bg-purple-100 text-purple-800 border border-purple-200';
      case ShipmentStatus.CANCELLED:
        return 'bg-gray-100 text-gray-800 border border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getColors(status)}`}>
      {status}
    </span>
  );
};