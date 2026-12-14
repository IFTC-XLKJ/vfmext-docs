import type {ReactNode, SVGProps} from 'react';
import clsx from 'clsx';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

type FeatureItem = {
  title: string;
  icon: ReactNode;
  description: ReactNode;
};

/* ---------- 简洁线性图标（stroke 风格） ---------- */

function IconBase({children, ...props}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}>
      {children}
    </svg>
  );
}

function FolderIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </IconBase>
  );
}

function PackageIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </IconBase>
  );
}

function ZapIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </IconBase>
  );
}

function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </IconBase>
  );
}

const FeatureList: FeatureItem[] = [
  {
    title: '面向文件与目录',
    icon: <FolderIcon />,
    description: (
      <>
        一切围绕文件展开：列表、选择、预览、批量操作与右键菜单，都能成为扩展的用武之地。
      </>
    ),
  },
  {
    title: 'Rhino 1.9.3 运行时',
    icon: <ZapIcon />,
    description: (
      <>
        扩展由 JavaScript 编写并在 Rhino 引擎中执行，无需重型工具链，贴近 Web 开发习惯。
      </>
    ),
  },
  {
    title: '松耦合、可组合',
    icon: <PackageIcon />,
    description: (
      <>
        以声明式清单注册能力与权限，多个扩展按需启用、互不干扰，协同增强文件管理体验。
      </>
    ),
  },
  {
    title: '全链路文档',
    icon: <BookIcon />,
    description: (
      <>
        从概念入门、API 参考到实战案例，覆盖扩展开发的每一个环节，随查随用。
      </>
    ),
  },
];

function Feature({title, icon, description}: FeatureItem) {
  return (
    <div className="col col--6">
      <div className={clsx(styles.card)}>
        <div className={styles.iconBox}>{icon}</div>
        <div className={styles.cardBody}>
          <Heading as="h3" className={styles.cardTitle}>
            {title}
          </Heading>
          <p className={styles.cardDesc}>{description}</p>
        </div>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className={styles.heading}>
          <span className={styles.tag}>Why Extend</span>
          <Heading as="h2">扩展能为文件管理带来什么</Heading>
          <p>不止于管理文件——扩展让 VF 管理器拥有更丰富的能力与交互。</p>
        </div>
        <div className="row">
          {FeatureList.map((props, idx) => (
            <Feature key={idx} {...props} />
          ))}
        </div>
      </div>
    </section>
  );
}
