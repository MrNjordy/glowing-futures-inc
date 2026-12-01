// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title Shift Names
/// @author Glowing Futures Inc.
/// @notice A name for your wallet, shown on the shift terminal instead of the address. Each wallet sets its own name;
///         nobody can set or change anyone else's. Names are unique, whatever the capitals ("Chet" and "CHET" are
///         the same name), 1 to 20 characters: letters, digits, spaces (one at a time, not at either end), "-",
///         "_" and ".". An empty name clears yours and frees it for someone else.
/// @dev No owner and nothing to pay. Plain ASCII only, so no name can imitate another with look-alike characters.
contract ShiftNames {
    uint256 public constant MAX_LENGTH = 20;

    /// @notice The name a wallet has set ("" for none).
    mapping(address account => string) public nameOf;
    /// @notice Who holds a name, by `keyOf(name)` (zero when free).
    mapping(bytes32 key => address) public holderOf;

    event NameSet(address indexed account, string name);

    error BadName();
    error NameTaken(address holder);

    /// @notice Sets your name, or clears it with "".
    function setName(string calldata name) external {
        bytes memory b = bytes(name);
        string memory old = nameOf[msg.sender];
        if (bytes(old).length != 0) delete holderOf[_key(bytes(old))];
        if (b.length == 0) {
            delete nameOf[msg.sender];
            emit NameSet(msg.sender, "");
            return;
        }
        _check(b);
        bytes32 key = _key(b);
        address holder = holderOf[key];
        if (holder != address(0)) revert NameTaken(holder);
        holderOf[key] = msg.sender;
        nameOf[msg.sender] = name;
        emit NameSet(msg.sender, name);
    }

    /// @notice The names of several wallets at once ("" where none is set).
    function namesOf(address[] calldata accounts) external view returns (string[] memory names) {
        names = new string[](accounts.length);
        for (uint256 i; i < accounts.length; i++) {
            names[i] = nameOf[accounts[i]];
        }
    }

    /// @notice The key a name is held under: the same for any mix of capitals.
    function keyOf(string calldata name) external pure returns (bytes32) {
        return _key(bytes(name));
    }

    /// @notice Whether a name could be taken by `account` right now.
    function available(string calldata name, address account) external view returns (bool) {
        bytes memory b = bytes(name);
        if (b.length == 0 || b.length > MAX_LENGTH || !_valid(b)) return false;
        address holder = holderOf[_key(b)];
        return holder == address(0) || holder == account;
    }

    function _check(bytes memory b) internal pure {
        if (b.length > MAX_LENGTH || !_valid(b)) revert BadName();
    }

    function _valid(bytes memory b) internal pure returns (bool) {
        if (b[0] == 0x20 || b[b.length - 1] == 0x20) return false;
        for (uint256 i; i < b.length; i++) {
            bytes1 c = b[i];
            bool ok = (c >= 0x30 && c <= 0x39) // 0-9
                || (c >= 0x41 && c <= 0x5a) // A-Z
                || (c >= 0x61 && c <= 0x7a) // a-z
                || c == 0x2d || c == 0x5f || c == 0x2e // - _ .
                || (c == 0x20 && b[i - 1] != 0x20); // a single space (never first, checked above)
            if (!ok) return false;
        }
        return true;
    }

    function _key(bytes memory b) internal pure returns (bytes32) {
        bytes memory lower = new bytes(b.length);
        for (uint256 i; i < b.length; i++) {
            bytes1 c = b[i];
            lower[i] = (c >= 0x41 && c <= 0x5a) ? bytes1(uint8(c) + 32) : c;
        }
        return keccak256(lower);
    }
}
