import BaseService, {API_API_SERVER} from "./base.service";
import {EegParticipant} from "../models/members.model";
import {AuthService} from "./auth.service";
import {SelectedPeriod} from "../models/energy.model";
import {Metering} from "../models/meteringpoint.model";
import {normalizeEmailList} from "../util/EmailAddress.util";

// Canonical e-mail format on every write: trim each ';'-part, no
// spaces. The backend enforces the same rule server-side.
const withNormalizedEmail = (participant: EegParticipant): EegParticipant =>
  participant.contact?.email !== undefined
    ? {...participant, contact: {...participant.contact, email: normalizeEmailList(participant.contact.email)}}
    : participant

export class ParticipantService extends BaseService {
  public constructor(authService: AuthService) {
    super(authService);
  }

  async archiveParticipant(tenant: string, id: string): Promise<any> {
    const token = await this.lookupToken()
    return this.requestJson(`${API_API_SERVER}/participant/${id}`, {
      method: 'DELETE',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Accept-Type': 'application/json'
      },
    });
  }

  async updateParticipantPartial(tenant: string, id: string, value: { path: string, value: any }): Promise<EegParticipant> {
    const token = await this.lookupToken()
    if (value.path === "contact.email" && typeof value.value === "string") {
      value = {...value, value: normalizeEmailList(value.value)}
    }
    return this.requestJson(`${API_API_SERVER}/participant/v2/${id}`, {
      method: 'PUT',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Accept-Type': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(value),
    });

  }

  async fetchParicipants(tenant: string, period?: SelectedPeriod): Promise<EegParticipant[]> {
    const token = await this.lookupToken()
    let url = "participant"
    if (period) {
      url += `?type=${period.type}&year=${period.year}&segment=${period.segment}`
    }
    return await this.requestJson(`${API_API_SERVER}/${url}`, {
      method: 'GET',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Accept': 'application/json'
      }
    });
  }

  async createParticipant(tenant: string, participant: EegParticipant): Promise<EegParticipant> {
    const token = await this.lookupToken()
    return await this.requestJson(`${API_API_SERVER}/participant`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(withNormalizedEmail(participant))
    });
  }

  async updateParticipant(tenant: string, participant: EegParticipant): Promise<EegParticipant> {
    const token = await this.lookupToken()
    return await this.requestJson(`${API_API_SERVER}/participant/${participant.id}`, {
      method: 'PUT',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(withNormalizedEmail(participant))
    });
  }

  async confirmParticipant(tenant: string, pid: string, meters: Metering[]/*, data: FormData*/): Promise<EegParticipant> {
    const token = await this.lookupToken()
    return await this.requestJson(`${API_API_SERVER}/participant/${pid}/confirm`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeaders(token, tenant),
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(meters)
    });

  }

}
