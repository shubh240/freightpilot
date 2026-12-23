/**
 * Who can do what in FreightPilot.
 *
 * shipper – a customer company: books shipments, sees only its own data
 * ops     – transport company staff: manages shipments, documents, approvals
 * admin   – owner: everything, including users
 */
export enum Role {
  Shipper = 'shipper',
  Ops = 'ops',
  Admin = 'admin',
}
