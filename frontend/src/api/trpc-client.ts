import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';

export const trpc = createTRPCProxyClient<any>({
  links: [
    httpBatchLink({
      url: '/trpc',
    }),
  ],
}) as any;
