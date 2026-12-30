import { useDispatch } from 'react-redux';
import { addToast } from '../redux/slices/uiSlice.js';

export function useToast() {
  const dispatch = useDispatch();
  return {
    success: (message, title) => dispatch(addToast({ message, type: 'success', title })),
    error: (message, title) => dispatch(addToast({ message, type: 'error', title })),
    warning: (message, title) => dispatch(addToast({ message, type: 'warning', title })),
    info: (message, title) => dispatch(addToast({ message, type: 'info', title })),
  };
}
