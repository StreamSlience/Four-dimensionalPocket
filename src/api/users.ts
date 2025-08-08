import api from './api';

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'user';
  status: 'active' | 'disabled';
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: 'admin' | 'user';
  status: 'active' | 'disabled';
}

export interface UpdateUserRequest {
  username?: string;
  role?: 'admin' | 'user';
  status?: 'active' | 'disabled';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterRequest {
  username: string;
  password: string;
}

// 获取所有用户
export const getAllUsers = async (): Promise<User[]> => {
  const response = await api.get('/user');
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '获取用户列表失败');
};

// 根据ID获取用户
export const getUserById = async (id: number): Promise<User> => {
  const response = await api.get(`/user/${id}`);
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '获取用户失败');
};

// 创建用户
export const createUser = async (userData: CreateUserRequest): Promise<User> => {
  const response = await api.post('/user', userData);
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '创建用户失败');
};

// 更新用户
export const updateUser = async (id: number, userData: UpdateUserRequest): Promise<User> => {
  const response = await api.put(`/user/${id}`, userData);
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '更新用户失败');
};

// 删除用户
export const deleteUser = async (id: number): Promise<void> => {
  const response = await api.delete(`/user/${id}`);
  if (!response.data.success) {
    throw new Error(response.data.message || '删除用户失败');
  }
};

// 切换用户状态
export const toggleUserStatus = async (id: number): Promise<void> => {
  const response = await api.post(`/user/${id}/toggle-status`);
  if (!response.data.success) {
    throw new Error(response.data.message || '切换用户状态失败');
  }
};

// 重置密码
export const resetPassword = async (id: number, newPassword: string): Promise<void> => {
  const response = await api.post(`/user/${id}/reset-password`, { newPassword });
  if (!response.data.success) {
    throw new Error(response.data.message || '重置密码失败');
  }
};

// 用户登录
export const loginUser = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await api.post('/user/login', credentials);
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '登录失败');
};

// 用户注册
export const registerUser = async (userData: RegisterRequest): Promise<User> => {
  const response = await api.post('/user/register', userData);
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '注册失败');
};

// 搜索用户
export const searchUsers = async (keyword?: string): Promise<User[]> => {
  const response = await api.get('/user/search', {
    params: { keyword }
  });
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.message || '搜索用户失败');
};