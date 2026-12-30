import { ApiError } from '../utils/errors.js';

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new ApiError(400, details[0]?.message || 'Validation failed', details)
      );
    }
    req[target] = result.data;
    next();
  };
}
