import type { FirstMeasurement } from '@/features/readings/useSecondMeasurementFlow';

export interface PhotoEntryProps {
  onSaved: (reading: FirstMeasurement) => void;
}
