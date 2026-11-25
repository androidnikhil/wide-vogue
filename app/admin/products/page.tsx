import Link from 'next/link';
import { getAllProducts, deleteProduct } from '@/lib/actions/product.action';
import { formatCurrency, formatId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Pagination from '@/components/shared/pagination';
import DeleteDialog from '@/components/shared/delete-dialog';
import { requireAdmin } from '@/lib/auth-guard';
import PublishToggleButton from '@/components/admin/publish-toggle-button';
import FeaturedToggleButton from '@/components/admin/featured-toggle-button';

const AdminProductsPage = async (props: {
  searchParams: Promise<{
    page: string;
    query: string;
    category: string;
  }>;
}) => {
  await requireAdmin();

  const searchParams = await props.searchParams;

  const page = Number(searchParams.page) || 1;
  const searchText = searchParams.query || '';
  const category = searchParams.category || '';

  const products = await getAllProducts({
    query: searchText,
    page,
    category,
  });

  return (
    <div className='space-y-6'>
      <div className='flex-between'>
        <div className='flex items-center gap-3'>
          <h1 className='text-3xl font-display-lg text-primary font-bold'>Products</h1>
          {searchText && (
            <div>
              Filtered by <i>&quot;{searchText}&quot;</i>{' '}
              <Link href='/admin/products'>
                <Button variant='outline' size='sm'>
                  Remove Filter
                </Button>
              </Link>
            </div>
          )}
        </div>
        <Button asChild variant='default'>
          <Link href='/admin/products/create'>Create Product</Link>
        </Button>
      </div>

      <div className='bg-surface shadow-md rounded-2xl border border-secondary/10 overflow-hidden'>
        <Table>
          <TableHeader className="bg-surface-container/50">
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>NAME</TableHead>
            <TableHead className='text-right'>PRICE</TableHead>
            <TableHead>CATEGORY</TableHead>
            <TableHead>STOCK</TableHead>
            <TableHead>FEATURED</TableHead>
            <TableHead>STATUS</TableHead>
            <TableHead>RATING</TableHead>
            <TableHead className='w-[100px]'>ACTIONS</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className='h-32 text-center text-muted-foreground'>
                {searchText ? (
                  <div className='space-y-2'>
                    <p className='text-base font-medium'>No products found matching &quot;{searchText}&quot;</p>
                    <p className='text-sm text-muted-foreground'>Try searching by product name, specific keyword, or ID (#C4A94E77).</p>
                  </div>
                ) : (
                  'No products found.'
                )}
              </TableCell>
            </TableRow>
          ) : (
            products.data.map((product: any) => (
              <TableRow key={product.id} className='hover:bg-surface-container-lowest'>
                <TableCell className="font-medium font-mono text-primary">{formatId(product.id)}</TableCell>
                <TableCell>{product.name}</TableCell>
                <TableCell className='text-right'>
                  {formatCurrency(product.price)}
                </TableCell>
                <TableCell>{product.category}</TableCell>
                <TableCell>{product.stock}</TableCell>
                <TableCell>
                  <FeaturedToggleButton id={product.id} isFeatured={Boolean(product.isFeatured)} />
                </TableCell>
                <TableCell>
                  <PublishToggleButton id={product.id} isPublished={product.isPublished !== false} />
                </TableCell>
                <TableCell>{product.rating}</TableCell>
                <TableCell className='flex gap-1'>
                  <Button asChild variant='outline' size='sm'>
                    <Link href={`/admin/products/${product.id}`}>Edit</Link>
                  </Button>
                  <DeleteDialog id={product.id} action={deleteProduct} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>
      {products.totalPages > 1 && (
        <Pagination page={page} totalPages={products.totalPages} />
      )}
    </div>
  );
};

export default AdminProductsPage;
