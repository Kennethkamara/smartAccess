// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AuditLog
 * @dev Smart contract for immutable audit logging of facility access events
 * @notice This contract stores audit logs on the blockchain for the Sierra Leone Government
 */
contract AuditLog is Ownable {
    struct LogEntry {
        string eventType;
        string entityType;
        string entityId;
        string details;
        address userAddress;
        uint256 timestamp;
        uint256 blockNumber;
    }

    event LogCreated(
        uint256 indexed logId,
        string eventType,
        string entityType,
        string entityId,
        address indexed userAddress,
        uint256 timestamp
    );

    LogEntry[] private logs;
    mapping(string => uint256[]) private entityLogs; // entityId => logIds

    /**
     * @dev Create a new audit log entry
     * @param eventType Type of event (e.g., "VISITOR_CHECK_IN", "VEHICLE_ENTRY")
     * @param entityType Type of entity (e.g., "Visitor", "Vehicle")
     * @param entityId Unique identifier of the entity
     * @param details JSON string with additional details
     */
    function logEvent(
        string memory eventType,
        string memory entityType,
        string memory entityId,
        string memory details
    ) public returns (uint256) {
        uint256 logId = logs.length;
        
        LogEntry memory newLog = LogEntry({
            eventType: eventType,
            entityType: entityType,
            entityId: entityId,
            details: details,
            userAddress: msg.sender,
            timestamp: block.timestamp,
            blockNumber: block.number
        });

        logs.push(newLog);
        entityLogs[entityId].push(logId);

        emit LogCreated(
            logId,
            eventType,
            entityType,
            entityId,
            msg.sender,
            block.timestamp
        );

        return logId;
    }

    /**
     * @dev Get a log entry by ID
     */
    function getLog(uint256 logId) public view returns (LogEntry memory) {
        require(logId < logs.length, "Log does not exist");
        return logs[logId];
    }

    /**
     * @dev Get all log IDs for a specific entity
     */
    function getEntityLogs(string memory entityId) public view returns (uint256[] memory) {
        return entityLogs[entityId];
    }

    /**
     * @dev Get total number of logs
     */
    function getTotalLogs() public view returns (uint256) {
        return logs.length;
    }

    /**
     * @dev Get logs in a range (for pagination)
     */
    function getLogsRange(uint256 start, uint256 end) public view returns (LogEntry[] memory) {
        require(end <= logs.length, "End index out of bounds");
        require(start <= end, "Invalid range");
        
        uint256 length = end - start;
        LogEntry[] memory result = new LogEntry[](length);
        
        for (uint256 i = 0; i < length; i++) {
            result[i] = logs[start + i];
        }
        
        return result;
    }
}

