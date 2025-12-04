'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav>
      <ul>
        <li>
          <Link href="/" className={pathname === '/' ? 'active' : ''}>
            ホーム
          </Link>
        </li>
        <li>
          <Link href="/tasks" className={pathname === '/tasks' ? 'active' : ''}>
            固定業務登録
          </Link>
        </li>
        <li>
          <Link href="/records" className={pathname === '/records' ? 'active' : ''}>
            一覧
          </Link>
        </li>
        <li>
          <Link href="/summary" className={pathname === '/summary' ? 'active' : ''}>
            集計
          </Link>
        </li>
      </ul>
    </nav>
  );
}
