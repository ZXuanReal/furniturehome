import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/FormFields';
import { SeoHead } from '@/components/common/SeoHead';

const loginSchema = z.object({
  email: z.string().email('Email không đúng định dạng'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    try {
      const user = await login(values.email, values.password);
      toast.success(`Chào mừng trở lại, ${user.fullName}`);
      if (fromPath) {
        navigate(fromPath, { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'STAFF') {
        navigate('/staff', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Đăng nhập thất bại'));
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'Password123!');
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <SeoHead
        title="Đăng nhập — FurniHome"
        description="Đăng nhập tài khoản FurniHome để quản lý giỏ hàng, đơn hàng và không gian làm việc."
        noindex
      />
      <div className="w-full max-w-md rounded-3xl border border-beige bg-white p-8 shadow-soft">
        <div className="text-center mb-7">
          <p className="text-xs uppercase tracking-widest text-brown mb-1">FurniHome</p>
          <h1 className="font-serif text-3xl text-ink">Đăng nhập</h1>
          <p className="mt-1.5 text-sm text-muted">
            Truy cập tài khoản mua sắm hoặc không gian làm việc
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@furnihome.vn"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Mật khẩu"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Đăng nhập
          </Button>
        </form>

        {/* Demo Quick Fill */}
        <div className="mt-6 rounded-2xl bg-ivory p-4 border border-beige">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brown mb-2">
            Tài khoản Demo nhanh (Mật khẩu: Password123!)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer@furnihome.vn')}
              className="rounded-xl border border-wood/30 bg-white py-1.5 text-xs font-medium hover:bg-beige/40"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('staff@furnihome.vn')}
              className="rounded-xl border border-wood/30 bg-white py-1.5 text-xs font-medium hover:bg-beige/40"
            >
              Staff
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@furnihome.vn')}
              className="rounded-xl border border-wood/30 bg-white py-1.5 text-xs font-medium hover:bg-beige/40"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-medium text-olive underline hover:text-brown">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
};

const registerSchema = z.object({
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự'),
  email: z.string().email('Email không đúng định dạng'),
  phone: z.string().optional(),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterForm) => {
    try {
      await registerUser(values);
      toast.success('Đăng ký tài khoản thành công!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Đăng ký thất bại'));
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <SeoHead
        title="Đăng ký tài khoản — FurniHome"
        description="Tạo tài khoản FurniHome để lưu sản phẩm yêu thích, địa chỉ giao hàng và theo dõi đơn hàng."
        noindex
      />
      <div className="w-full max-w-md rounded-3xl border border-beige bg-white p-8 shadow-soft">
        <div className="text-center mb-7">
          <p className="text-xs uppercase tracking-widest text-brown mb-1">FurniHome</p>
          <h1 className="font-serif text-3xl text-ink">Tạo tài khoản</h1>
          <p className="mt-1.5 text-sm text-muted">
            Lưu danh sách yêu thích, địa chỉ và theo dõi đơn hàng dễ dàng
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Họ và tên"
            placeholder="Nguyễn Văn A"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="Email"
            type="email"
            placeholder="name@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Số điện thoại"
            placeholder="0909xxxxxx"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Mật khẩu"
            type="password"
            placeholder="Tối thiểu 6 ký tự"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Đăng ký tài khoản
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-medium text-olive underline hover:text-brown">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};
