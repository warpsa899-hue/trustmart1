// src/utils/queryHelpers.js
exports.buildQuery = (filters = {}) => {
  const query = {};

  Object.keys(filters).forEach((key) => {
    if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
      query[key] = filters[key];
    }
  });

  return query;
};

exports.buildSearchQuery = (search, fields = []) => {
  if (!search) return {};

  const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  if (fields.length === 0) {
    return { $text: { $search: search } };
  }

  const orConditions = fields.map((field) => ({
    [field]: { $regex: searchRegex },
  }));

  return { $or: orConditions };
};

exports.buildDateRangeQuery = (startDate, endDate, field = 'createdAt') => {
  const query = {};

  if (startDate || endDate) {
    query[field] = {};
    if (startDate) query[field].$gte = new Date(startDate);
    if (endDate) query[field].$lte = new Date(endDate);
  }

  return query;
};

exports.parseSort = (sortString, defaultSort = { createdAt: -1 }) => {
  if (!sortString) return defaultSort;

  const sort = {};
  const fields = sortString.split(',');

  fields.forEach((field) => {
    if (field.startsWith('-')) {
      sort[field.substring(1)] = -1;
    } else {
      sort[field] = 1;
    }
  });

  return sort;
};

exports.parsePagination = (page = 1, limit = 20) => {
  const pageNum = Math.max(parseInt(page), 1);
  const limitNum = Math.min(Math.max(parseInt(limit), 1), 100);
  const skip = (pageNum - 1) * limitNum;

  return { page: pageNum, limit: limitNum, skip };
};
