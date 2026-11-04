/**
 * Middleware factory for validating incoming request payloads using Zod schemas
 * @param {import('zod').ZodSchema} schema
 * @param {'body'|'query'|'params'} source
 */
export const validateRequest = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      const validatedData = await schema.parseAsync(req[source]);
      req[source] = validatedData;
      next();
    } catch (err) {
      next(err);
    }
  };
};

export default validateRequest;
