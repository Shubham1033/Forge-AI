from typing import Dict, Any, Callable, List
from pydantic import BaseModel, Field

class ToolDescriptor(BaseModel):
    name: str
    description: str
    parameters_schema: Dict[str, Any]
    requires_network: bool = False
    timeout_seconds: int = 5

class ToolRegistry:
    def __init__(self):
        self._descriptors: Dict[str, ToolDescriptor] = {}
        self._handlers: Dict[str, Callable[..., Any]] = {}

    def register(self, descriptor: ToolDescriptor, handler: Callable[..., Any]):
        self._descriptors[descriptor.name] = descriptor
        self._handlers[descriptor.name] = handler

    def get_descriptor(self, name: str) -> ToolDescriptor:
        if name not in self._descriptors:
            raise KeyError(f"Tool '{name}' is not in the registry.")
        return self._descriptors[name]

    def list_tools(self) -> List[ToolDescriptor]:
        return list(self._descriptors.values())

    def execute(self, name: str, **kwargs) -> Any:
        if name not in self._handlers:
            raise ValueError(f"Unauthorized tool '{name}'. Tool is not registered.")
        return self._handlers[name](**kwargs)

tool_registry = ToolRegistry()
