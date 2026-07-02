// This is a dummy service, replace with real DB logic later

export const loginUser = async (email, password) => {
  if (email === 'test@example.com' && password === 'password') {
    return { token: 'dummy-jwt-token', user: { id: 1, email } };
  }
  throw new Error('Invalid credentials');
};

export const registerUser = async (email, password) => {
  return { user: { id: 2, email } };
};
