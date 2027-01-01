function makeValidator(source, schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: result.error.flatten().fieldErrors,
      });
    }
    req[source] = result.data;
    return next();
  };
}

/**
 * Validates req.body against a Zod schema.
 */
export const validateBody = (schema) => makeValidator('body', schema);

/**
 * Validates req.query against a Zod schema.
 */
export const validateQuery = (schema) => makeValidator('query', schema);

/**
 * Validates req.params against a Zod schema.
 */
export const validateParams = (schema) => makeValidator('params', schema);
