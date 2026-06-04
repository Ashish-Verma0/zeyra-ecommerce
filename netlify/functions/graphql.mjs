import { proxyGraphqlFetch } from "../../server/saleorProxy.mjs";

export default async (request) => proxyGraphqlFetch(request, process.env);
