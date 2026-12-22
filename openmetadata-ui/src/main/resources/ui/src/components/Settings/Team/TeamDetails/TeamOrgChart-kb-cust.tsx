/*
 *  Copyright 2026 Collate.
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *  http://www.apache.org/licenses/LICENSE-2.0
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */
import { Spin, Typography } from 'antd';
import { AxiosError } from 'axios';
import {
  FC,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Handle,
  Node,
  NodeProps,
  Position,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useNavigate } from 'react-router-dom';
import { TabSpecificField } from '../../../../enums/entity.enum';
import { Team } from '../../../../generated/entity/teams/team';
import { Include } from '../../../../generated/type/include';
import { getTeams } from '../../../../rest/teamsAPI';
import { getEntityName } from '../../../../utils/EntityNameUtils';
import { getTeamsWithFqnPath } from '../../../../utils/RouterUtils';
import { showErrorToast } from '../../../../utils/ToastUtils';

const NODE_WIDTH = 260;
const NODE_HEIGHT = 56;
const INDENT = 56;
const ROW_GAP = 14;
const INITIAL_EXPAND_DEPTH = 1;
const EXPANDED_STORAGE_PREFIX = 'teamOrgChartExpanded:';

// Which teams were expanded is kept in sessionStorage so that opening a team
// from the chart and coming back lands on the same expanded view, not on the
// collapsed default.
const readExpanded = (rootFqn: string): Set<string> | null => {
  try {
    const raw = sessionStorage.getItem(EXPANDED_STORAGE_PREFIX + rootFqn);

    return raw ? new Set<string>(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

const writeExpanded = (rootFqn: string, expanded: string[]) => {
  try {
    sessionStorage.setItem(
      EXPANDED_STORAGE_PREFIX + rootFqn,
      JSON.stringify(expanded)
    );
  } catch {
    // storage unavailable - the chart just won't remember its state
  }
};

interface OrgNode {
  team: Team;
  // undefined = children not fetched yet
  childFqns?: string[];
  expanded: boolean;
  loading: boolean;
}

interface OrgNodeData {
  team: Team;
  expanded: boolean;
  loading: boolean;
  hasChildren: boolean;
  isRoot: boolean;
  onToggle: (fqn: string) => void;
  onOpen: (fqn: string) => void;
}

const TeamOrgNode = memo(({ data }: NodeProps<OrgNodeData>) => {
  const { team, expanded, loading, hasChildren, isRoot, onToggle, onOpen } =
    data;
  const fqn = team.fullyQualifiedName ?? team.name;

  return (
    <div
      className="tw:flex tw:items-center tw:justify-between tw:rounded-lg tw:border tw:bg-white tw:px-3 tw:shadow-sm"
      data-testid={`org-node-${team.name}`}
      style={{
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        borderColor: isRoot ? '#2e90fa' : '#d0d5dd',
        borderWidth: isRoot ? 2 : 1,
      }}>
      <Handle
        isConnectable={false}
        position={Position.Left}
        style={{ opacity: 0 }}
        type="target"
      />
      <div
        className="tw:min-w-0 tw:flex-1 tw:cursor-pointer"
        onClick={() => onOpen(fqn)}>
        <Typography.Text ellipsis strong style={{ display: 'block' }}>
          {getEntityName(team)}
        </Typography.Text>
        <Typography.Text ellipsis style={{ fontSize: 12 }} type="secondary">
          {team.teamType}
          {hasChildren ? ` · ${team.childrenCount}` : ''}
        </Typography.Text>
      </div>
      {hasChildren && (
        <button
          className="tw:ml-2 tw:flex tw:h-6 tw:w-6 tw:shrink-0 tw:cursor-pointer tw:items-center tw:justify-center tw:rounded-full tw:border tw:border-gray-300 tw:bg-gray-50"
          data-testid={`org-toggle-${team.name}`}
          type="button"
          onClick={() => onToggle(fqn)}>
          {loading ? <Spin size="small" /> : expanded ? '−' : '+'}
        </button>
      )}
      <Handle
        isConnectable={false}
        position={Position.Bottom}
        style={{ left: 28, opacity: 0 }}
        type="source"
      />
    </div>
  );
});

const NODE_TYPES = { teamOrgNode: TeamOrgNode };

/**
 * Lays out the visible part of the tree as a vertical, indented hierarchy:
 * every team is one row, and a team's children are stacked directly below
 * it, indented one level, joined to it by an elbow connector. Depth grows
 * to the right, the list grows downward - so a level with many departments
 * stays a readable column instead of fanning out sideways.
 */
const layoutTree = (
  rootFqn: string,
  nodes: Record<string, OrgNode>,
  handlers: Pick<OrgNodeData, 'onToggle' | 'onOpen'>
) => {
  const flowNodes: Node<OrgNodeData>[] = [];
  const flowEdges: Edge[] = [];

  // Places `fqn` at (depth, y) and returns the y where the next row starts.
  const place = (fqn: string, depth: number, y: number, parent?: string) => {
    const node = nodes[fqn];
    if (!node) {
      return y;
    }

    flowNodes.push({
      id: fqn,
      type: 'teamOrgNode',
      position: { x: depth * INDENT, y },
      draggable: false,
      data: {
        team: node.team,
        expanded: node.expanded,
        loading: node.loading,
        hasChildren: (node.team.childrenCount ?? 0) > 0,
        isRoot: fqn === rootFqn,
        ...handlers,
      },
    });
    if (parent) {
      flowEdges.push({
        id: `${parent}->${fqn}`,
        source: parent,
        target: fqn,
        type: 'smoothstep',
        pathOptions: { borderRadius: 8 },
      });
    }

    let nextY = y + NODE_HEIGHT + ROW_GAP;
    if (node.expanded) {
      (node.childFqns ?? []).forEach((child) => {
        nextY = place(child, depth + 1, nextY, fqn);
      });
    }

    return nextY;
  };

  place(rootFqn, 0, 0);

  return { flowNodes, flowEdges };
};

interface TeamOrgChartProps {
  rootTeam: Team;
  showDeletedTeam?: boolean;
}

const TeamOrgChartInner: FC<TeamOrgChartProps> = ({
  rootTeam,
  showDeletedTeam,
}) => {
  const navigate = useNavigate();
  const rootFqn = rootTeam.fullyQualifiedName ?? rootTeam.name;
  const [nodes, setNodes] = useState<Record<string, OrgNode>>({
    [rootFqn]: { team: rootTeam, expanded: false, loading: false },
  });
  const restoredRef = useRef<Set<string> | null>(readExpanded(rootFqn));
  const persistEnabledRef = useRef(false);

  // Children are loaded per node, on demand - and only with childrenCount
  // (a cheap lookup) rather than userCount, which the server computes by
  // walking every descendant team's members and is what makes the regular
  // hierarchy table slow on a large organization.
  const loadChildren = useCallback(
    async (fqn: string, remainingDepth: number) => {
      setNodes((prev) => ({
        ...prev,
        [fqn]: { ...prev[fqn], loading: true, expanded: true },
      }));
      try {
        const { data } = await getTeams({
          parentTeam: fqn,
          include: showDeletedTeam ? Include.Deleted : Include.NonDeleted,
          fields: [TabSpecificField.CHILDREN_COUNT],
        });
        const childFqns = data.map(
          (team) => team.fullyQualifiedName ?? team.name
        );
        setNodes((prev) => {
          const next = { ...prev };
          data.forEach((team) => {
            const childFqn = team.fullyQualifiedName ?? team.name;
            next[childFqn] = prev[childFqn] ?? {
              team,
              expanded: false,
              loading: false,
            };
          });
          next[fqn] = {
            ...prev[fqn],
            childFqns,
            loading: false,
            expanded: true,
          };

          return next;
        });
        const restored = restoredRef.current;
        if (remainingDepth > 0 || restored) {
          await Promise.all(
            data
              .filter(
                (team) =>
                  (team.childrenCount ?? 0) > 0 &&
                  (remainingDepth > 0 ||
                    restored?.has(team.fullyQualifiedName ?? team.name))
              )
              .map((team) =>
                loadChildren(
                  team.fullyQualifiedName ?? team.name,
                  remainingDepth - 1
                )
              )
          );
        }
      } catch (error) {
        showErrorToast(error as AxiosError);
        setNodes((prev) => ({
          ...prev,
          [fqn]: { ...prev[fqn], loading: false, expanded: false },
        }));
      }
    },
    [showDeletedTeam]
  );

  useEffect(() => {
    let cancelled = false;
    const restored = restoredRef.current;
    persistEnabledRef.current = false;
    loadChildren(rootFqn, restored ? 0 : INITIAL_EXPAND_DEPTH).then(() => {
      if (!cancelled) {
        restoredRef.current = null;
        persistEnabledRef.current = true;
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootFqn, showDeletedTeam]);

  useEffect(() => {
    if (persistEnabledRef.current) {
      writeExpanded(
        rootFqn,
        Object.entries(nodes)
          .filter(([, node]) => node.expanded && node.childFqns)
          .map(([fqn]) => fqn)
      );
    }
  }, [nodes, rootFqn]);

  const onToggle = useCallback(
    (fqn: string) => {
      const node = nodes[fqn];
      if (!node || node.loading) {
        return;
      }
      if (node.childFqns === undefined) {
        loadChildren(fqn, 0);
      } else {
        setNodes((prev) => ({
          ...prev,
          [fqn]: { ...prev[fqn], expanded: !prev[fqn].expanded },
        }));
      }
    },
    [nodes, loadChildren]
  );

  const onOpen = useCallback(
    (fqn: string) => navigate(getTeamsWithFqnPath(fqn)),
    [navigate]
  );

  const { flowNodes, flowEdges } = useMemo(
    () => layoutTree(rootFqn, nodes, { onToggle, onOpen }),
    [rootFqn, nodes, onToggle, onOpen]
  );

  return (
    <div
      className="tw:rounded-lg tw:border tw:border-gray-200"
      data-testid="team-org-chart"
      style={{ height: 'calc(100vh - 320px)', minHeight: 420 }}>
      <ReactFlow
        defaultViewport={{ x: 24, y: 24, zoom: 1 }}
        edges={flowEdges}
        maxZoom={1.5}
        minZoom={0.3}
        nodeTypes={NODE_TYPES}
        nodes={flowNodes}
        nodesConnectable={false}
        nodesDraggable={false}
        panOnScroll
        proOptions={{ hideAttribution: true }}
        zoomOnScroll={false}>
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
};

const TeamOrgChart: FC<TeamOrgChartProps> = (props) => (
  <ReactFlowProvider>
    <TeamOrgChartInner {...props} />
  </ReactFlowProvider>
);

export default TeamOrgChart;
