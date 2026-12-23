import { ExecutionContext, Injectable } from '@nestjs/common';
import { CombinedAuthGuard } from '../../../common/guards/combine-auth.guard.js';

/**
 * Basic Auth atau JWT untuk `POST /upload-blob/token`, kecuali callback
 * `blob.upload-completed` dari server Vercel. Callback itu tidak membawa
 * header Authorization; keasliannya diverifikasi `handleUpload` lewat
 * signature `x-vercel-signature`.
 */
@Injectable()
export class BlobTokenAuthGuard extends CombinedAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    if (request.body?.type === 'blob.upload-completed') {
      return true;
    }
    return super.canActivate(context);
  }
}
