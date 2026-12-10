import { HttpMicroserviceRepository } from './HttpMicroserviceRepository.ts'
import { IndexedDbProjectRepository } from './IndexedDbProjectRepository.ts'
import type { IProjectRepository } from '../models/ports/IProjectRepository.ts'

/** Vite selects the HTTP API for the running app; Jest keeps the IndexedDB adapter. */
const useHttpRepository = typeof __PROJECT_STORAGE__ !== 'undefined'
  && __PROJECT_STORAGE__ === 'http'

export const projectRepository: IProjectRepository = useHttpRepository
  ? new HttpMicroserviceRepository()
  : new IndexedDbProjectRepository()
