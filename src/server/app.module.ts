import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AccessController } from './access/access.controller.js';
import { AccessService } from './access/access.service.js';
import { AuditController } from './audit/audit.controller.js';
import { AuditService } from './audit/audit.service.js';
import { ErrorFilter } from './common/errors.js';
import { PrismaService } from './common/prisma.service.js';
import { ExportController } from './export/export.controller.js';
import { KinshipController } from './kinship/kinship.controller.js';
import { KinshipService } from './kinship/kinship.service.js';
import { LegacyController } from './legacy.controller.js';
import { AncestryService } from './people/ancestry.service.js';
import { FileStore } from './library/file-store.js';
import { LibraryController } from './library/library.controller.js';
import { AnniversariesService } from './people/anniversaries.service.js';
import { PeopleController } from './people/people.controller.js';
import { PeopleService } from './people/people.service.js';
import { PlacesController } from './places/places.controller.js';
import { PlacesService } from './places/places.service.js';
import { RecordsController } from './records/records.controller.js';
import { InboxController } from './submissions/inbox.controller.js';
import { InboxService } from './submissions/inbox.service.js';
import { NoticeService } from './submissions/notice.service.js';
import { SubmissionsController } from './submissions/submissions.controller.js';
import { TextsController } from './texts/texts.controller.js';

@Module({
  // `dia` só aperta onde a rota pede. Aqui ele fica solto e curto, para não guardar endereços na memória por um dia.
  imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 240 }, { name: 'dia', ttl: 60_000, limit: 100_000 }])],
  controllers: [
    PeopleController,
    KinshipController,
    RecordsController,
    SubmissionsController,
    ExportController,
    LegacyController,
    PlacesController,
    LibraryController,
    AccessController,
    InboxController,
    TextsController,
    AuditController,
  ],
  providers: [
    PrismaService,
    AncestryService,
    PeopleService,
    AnniversariesService,
    KinshipService,
    AccessService,
    FileStore,
    InboxService,
    NoticeService,
    PlacesService,
    AuditService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: ErrorFilter },
  ],
})
export class AppModule {}
