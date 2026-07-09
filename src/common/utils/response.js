/**
 * Standard success response
 */
export const success = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    status: 'success',
    message,
    data,
  });
};

/**
 * Standard created response
 */
export const created = (res, data, message = 'Created successfully') => {
  return success(res, data, message, 201);
};

/**
 * Standard paginated response
 */
export const paginate = (res, result) => {
  const { total, page, limit, ...rest } = result;
  
  let responseData;
  if ('submissions' in rest) {
    responseData = { submissions: rest.submissions };
  } else if ('data' in rest) {
    responseData = rest.data;
  } else {
    responseData = rest;
  }

  return res.status(200).json({
    status: 'success',
    data: responseData,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};

/**
 * Standard error response
 */
export const error = (res, message = 'Internal Server Error', statusCode = 500) => {
  return res.status(statusCode).json({
    status: 'error',
    message,
  });
};
