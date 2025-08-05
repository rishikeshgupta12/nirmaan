/**
 * Generates a random 6-character alphanumeric key
 * @returns {string} A 6-character alphanumeric string
 */
export const generateUniqueKey = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  
  for (let i = 0; i < 6; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  
  return result;
};

/**
 * Validates if a key is in the correct format (6 alphanumeric characters)
 * @param {string} key - The key to validate
 * @returns {boolean} True if valid, false otherwise
 */
export const validateKey = (key) => {
  if (!key || typeof key !== 'string') return false;
  return /^[A-Z0-9]{6}$/.test(key.toUpperCase());
};

/**
 * Formats a key to uppercase and removes any invalid characters
 * @param {string} key - The key to format
 * @returns {string} The formatted key
 */
export const formatKey = (key) => {
  if (!key) return '';
  return key.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
};