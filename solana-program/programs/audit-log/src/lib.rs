use anchor_lang::prelude::*;

declare_id!("AuditLog1111111111111111111111111111111");

#[program]
pub mod audit_log {
    use super::*;

    pub fn log_event(
        ctx: Context<LogEvent>,
        event_type: String,
        entity_type: String,
        entity_id: String,
        details: String,
    ) -> Result<()> {
        let log_entry = &mut ctx.accounts.log_entry;
        let clock = Clock::get()?;

        log_entry.authority = ctx.accounts.authority.key();
        log_entry.event_type = event_type;
        log_entry.entity_type = entity_type;
        log_entry.entity_id = entity_id;
        log_entry.details = details;
        log_entry.timestamp = clock.unix_timestamp;
        log_entry.slot = clock.slot;

        msg!("Event logged: {} - {} - {}", log_entry.event_type, log_entry.entity_type, log_entry.entity_id);

        emit!(LogCreated {
            log_entry: log_entry.key(),
            event_type: log_entry.event_type.clone(),
            entity_type: log_entry.entity_type.clone(),
            entity_id: log_entry.entity_id.clone(),
            authority: log_entry.authority,
            timestamp: log_entry.timestamp,
        });

        Ok(())
    }

    pub fn initialize(_ctx: Context<Initialize>) -> Result<()> {
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}

#[derive(Accounts)]
#[instruction(event_type: String, entity_type: String, entity_id: String, details: String)]
pub struct LogEvent<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + // discriminator
        32 + // authority (Pubkey)
        4 + 100 + // event_type (String)
        4 + 100 + // entity_type (String)
        4 + 100 + // entity_id (String)
        4 + 500 + // details (String)
        8 + // timestamp (i64)
        8 // slot (u64)
    )]
    pub log_entry: Account<'info, LogEntry>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct LogEntry {
    pub authority: Pubkey,
    pub event_type: String,
    pub entity_type: String,
    pub entity_id: String,
    pub details: String,
    pub timestamp: i64,
    pub slot: u64,
}

#[event]
pub struct LogCreated {
    pub log_entry: Pubkey,
    pub event_type: String,
    pub entity_type: String,
    pub entity_id: String,
    pub authority: Pubkey,
    pub timestamp: i64,
}

